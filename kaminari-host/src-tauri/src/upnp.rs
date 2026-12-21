use serde::Serialize;
use std::net::{IpAddr, Ipv4Addr, UdpSocket};
use std::time::Duration;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpnpMapping {
    pub mapped: bool,
    pub cgnat_warning: bool,
    pub external_ip: Option<String>,
    pub message: String,
    #[serde(skip_serializing)]
    pub control_url: Option<String>,
    #[serde(skip_serializing)]
    pub service_type: Option<String>,
}

fn find_local_ipv4() -> Option<Ipv4Addr> {
    let sock = UdpSocket::bind("0.0.0.0:0").ok()?;
    sock.connect("8.8.8.8:80").ok()?;
    match sock.local_addr().ok()?.ip() {
        IpAddr::V4(ip) => Some(ip),
        IpAddr::V6(_) => None,
    }
}

fn extract_tag(xml: &str, tag: &str) -> Option<String> {
    let open = format!("<{tag}>");
    let close = format!("</{tag}>");
    let start = xml.find(&open)? + open.len();
    let end = xml[start..].find(&close)? + start;
    Some(xml[start..end].trim().to_string())
}

fn is_private_or_cgnat(ip: &str) -> bool {
    let Ok(addr) = ip.parse::<Ipv4Addr>() else {
        return false;
    };
    let [a, b, ..] = addr.octets();
    addr.is_private()
        || addr.is_loopback()
        || addr.is_link_local()
        || (a == 100 && (64..=127).contains(&b))
}

fn ssdp_discover_location() -> Option<String> {
    let socket = UdpSocket::bind("0.0.0.0:0").ok()?;
    socket.set_read_timeout(Some(Duration::from_millis(1800))).ok()?;

    let targets = [
        "urn:schemas-upnp-org:device:InternetGatewayDevice:1",
        "urn:schemas-upnp-org:device:InternetGatewayDevice:2",
        "urn:schemas-upnp-org:service:WANIPConnection:1",
        "urn:schemas-upnp-org:service:WANPPPConnection:1",
    ];

    for st in targets {
        let msg = format!(
            "M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: {st}\r\n\r\n"
        );
        let _ = socket.send_to(msg.as_bytes(), "239.255.255.250:1900");
    }

    let mut buf = [0u8; 4096];
    for _ in 0..8 {
        let Ok((n, src)) = socket.recv_from(&mut buf) else {
            break;
        };
        let src_ip = match src.ip() {
            IpAddr::V4(ip) if ip.is_private() => ip,
            _ => continue,
        };
        let resp = String::from_utf8_lossy(&buf[..n]);
        for line in resp.lines() {
            if let Some((k, v)) = line.split_once(':') {
                if k.trim().eq_ignore_ascii_case("LOCATION") {
                    let candidate = v.trim();
                    let Ok(parsed) = reqwest::Url::parse(candidate) else {
                        continue;
                    };
                    if parsed.scheme() != "http" && parsed.scheme() != "https" {
                        continue;
                    }
                    let Some(host_ip) = parsed
                        .host_str()
                        .and_then(|h| h.parse::<Ipv4Addr>().ok())
                    else {
                        continue;
                    };
                    if host_ip == src_ip && host_ip.is_private() {
                        return Some(candidate.to_string());
                    }
                }
            }
        }
    }
    None
}

fn same_origin(a: &reqwest::Url, b: &reqwest::Url) -> bool {
    a.scheme() == b.scheme()
        && a.host_str() == b.host_str()
        && a.port_or_known_default() == b.port_or_known_default()
}

fn find_wan_service(xml: &str, base_url: &str) -> Option<(String, String)> {
    let base_parsed = reqwest::Url::parse(base_url).ok()?;
    let services = [
        "urn:schemas-upnp-org:service:WANIPConnection:1",
        "urn:schemas-upnp-org:service:WANIPConnection:2",
        "urn:schemas-upnp-org:service:WANPPPConnection:1",
    ];

    for svc in services {
        if let Some(pos) = xml.find(svc) {
            let window_end = (pos + 1200).min(xml.len());
            let slice = &xml[pos..window_end];
            if let Some(ctrl) = extract_tag(slice, "controlURL") {
                let resolved = if ctrl.starts_with("http://") || ctrl.starts_with("https://") {
                    reqwest::Url::parse(&ctrl).ok()?
                } else {
                    base_parsed.join(&ctrl).ok()?
                };
                if !same_origin(&base_parsed, &resolved) {
                    continue;
                }
                return Some((resolved.to_string(), svc.to_string()));
            }
        }
    }
    None
}

async fn soap_call(
    client: &reqwest::Client,
    control_url: &str,
    service_type: &str,
    action: &str,
    body_xml: &str,
) -> Result<String, String> {
    let envelope = format!(
        r#"<?xml version="1.0"?>
<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
  <s:Body>{body_xml}</s:Body>
</s:Envelope>"#
    );

    let res = client
        .post(control_url)
        .header("Content-Type", "text/xml; charset=\"utf-8\"")
        .header("SOAPAction", format!("\"{service_type}#{action}\""))
        .body(envelope)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = res.status();
    let text = res.text().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        return Err(format!("UPnP {action} failed ({status})"));
    }
    Ok(text)
}

async fn add_mapping(
    client: &reqwest::Client,
    control_url: &str,
    service_type: &str,
    port: u16,
    protocol: &str,
    local_ip: Ipv4Addr,
) -> Result<(), String> {
    let body = format!(
        r#"<u:AddPortMapping xmlns:u="{service_type}">
  <NewRemoteHost></NewRemoteHost>
  <NewExternalPort>{port}</NewExternalPort>
  <NewProtocol>{protocol}</NewProtocol>
  <NewInternalPort>{port}</NewInternalPort>
  <NewInternalClient>{local_ip}</NewInternalClient>
  <NewEnabled>1</NewEnabled>
  <NewPortMappingDescription>Kaminari Voice</NewPortMappingDescription>
  <NewLeaseDuration>0</NewLeaseDuration>
</u:AddPortMapping>"#
    );
    soap_call(client, control_url, service_type, "AddPortMapping", &body)
        .await
        .map(|_| ())
}

async fn delete_mapping(
    client: &reqwest::Client,
    control_url: &str,
    service_type: &str,
    port: u16,
    protocol: &str,
) {
    let body = format!(
        r#"<u:DeletePortMapping xmlns:u="{service_type}">
  <NewRemoteHost></NewRemoteHost>
  <NewExternalPort>{port}</NewExternalPort>
  <NewProtocol>{protocol}</NewProtocol>
</u:DeletePortMapping>"#
    );
    let _ = soap_call(client, control_url, service_type, "DeletePortMapping", &body).await;
}

/// Attempt UPnP port forwarding for LiveKit TCP/UDP ports and check for CGNAT.
pub async fn map_voice_ports(tcp_port: u16, udp_port: u16) -> UpnpMapping {
    let Some(local_ip) = find_local_ipv4() else {
        return UpnpMapping {
            mapped: false,
            cgnat_warning: false,
            external_ip: None,
            message: "Could not determine local LAN IP for UPnP.".into(),
            control_url: None,
            service_type: None,
        };
    };

    let location = tokio::task::spawn_blocking(ssdp_discover_location)
        .await
        .ok()
        .flatten();

    let Some(location) = location else {
        return UpnpMapping {
            mapped: false,
            cgnat_warning: false,
            external_ip: None,
            message: format!(
                "No UPnP router found. Forward {tcp_port}/TCP and {udp_port}/UDP manually or use LiveKit Cloud fallback."
            ),
            control_url: None,
            service_type: None,
        };
    };

    let Ok(client) = reqwest::Client::builder()
        .timeout(Duration::from_secs(4))
        .redirect(reqwest::redirect::Policy::none())
        .build()
    else {
        return UpnpMapping {
            mapped: false,
            cgnat_warning: false,
            external_ip: None,
            message: "Failed to create HTTP client for UPnP.".into(),
            control_url: None,
            service_type: None,
        };
    };

    let Ok(desc_res) = client.get(&location).send().await else {
        return UpnpMapping {
            mapped: false,
            cgnat_warning: false,
            external_ip: None,
            message: "Router UPnP description endpoint unreachable.".into(),
            control_url: None,
            service_type: None,
        };
    };

    let Ok(xml) = desc_res.text().await else {
        return UpnpMapping {
            mapped: false,
            cgnat_warning: false,
            external_ip: None,
            message: "Invalid UPnP router description.".into(),
            control_url: None,
            service_type: None,
        };
    };

    let Some((control_url, service_type)) = find_wan_service(&xml, &location) else {
        return UpnpMapping {
            mapped: false,
            cgnat_warning: false,
            external_ip: None,
            message: "Router does not expose WANIPConnection/WANPPPConnection.".into(),
            control_url: None,
            service_type: None,
        };
    };

    let ext_body = format!(r#"<u:GetExternalIPAddress xmlns:u="{service_type}"></u:GetExternalIPAddress>"#);
    let external_ip = soap_call(&client, &control_url, &service_type, "GetExternalIPAddress", &ext_body)
        .await
        .ok()
        .and_then(|resp| extract_tag(&resp, "NewExternalIPAddress"));

    let cgnat_warning = external_ip
        .as_deref()
        .map(is_private_or_cgnat)
        .unwrap_or(false);

    let tcp_res = add_mapping(&client, &control_url, &service_type, tcp_port, "TCP", local_ip).await;
    let udp_res = add_mapping(&client, &control_url, &service_type, udp_port, "UDP", local_ip).await;

    match (tcp_res, udp_res) {
        (Ok(()), Ok(())) => UpnpMapping {
            mapped: true,
            cgnat_warning,
            external_ip,
            message: if cgnat_warning {
                "UPnP mapped, but router WAN IP looks like CGNAT/private. Switch to LiveKit Cloud fallback if voice fails."
                    .into()
            } else {
                format!("UPnP mapped {tcp_port}/TCP and {udp_port}/UDP cleanly.")
            },
            control_url: Some(control_url),
            service_type: Some(service_type),
        },
        (err1, err2) => UpnpMapping {
            mapped: false,
            cgnat_warning,
            external_ip,
            message: format!(
                "UPnP port mapping failed ({}; {}). Forward {tcp_port}/TCP & {udp_port}/UDP manually or use LiveKit Cloud fallback.",
                err1.err().unwrap_or_default(),
                err2.err().unwrap_or_default()
            ),
            control_url: Some(control_url),
            service_type: Some(service_type),
        },
    }
}

/// Remove previously created UPnP port mappings when stopping the server.
pub async fn unmap_voice_ports(mapping: &UpnpMapping, tcp_port: u16, udp_port: u16) {
    if !mapping.mapped {
        return;
    }
    let (Some(control_url), Some(service_type)) = (&mapping.control_url, &mapping.service_type) else {
        return;
    };
    if let Ok(client) = reqwest::Client::builder()
        .timeout(Duration::from_secs(3))
        .redirect(reqwest::redirect::Policy::none())
        .build()
    {
        delete_mapping(&client, control_url, service_type, tcp_port, "TCP").await;
        delete_mapping(&client, control_url, service_type, udp_port, "UDP").await;
    }
}
