mod upnp;

use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
use std::path::PathBuf;
use std::process::Stdio;
use std::sync::Arc;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::{Child, Command};
use tokio::sync::Mutex;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const MAX_LOGS: usize = 300;
const VOICE_TCP_PORT: u16 = 7881;
const VOICE_UDP_PORT: u16 = 7882;

const CLOUDFLARED_URL: &str =
    "https://github.com/cloudflare/cloudflared/releases/download/2026.12.2/cloudflared-windows-amd64.exe";
const CLOUDFLARED_SHA256: &str =
    "6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264";

const LIVEKIT_ZIP_URL: &str =
    "https://github.com/livekit/livekit/releases/download/v1.14.1/livekit_1.14.1_windows_amd64.zip";
const LIVEKIT_ZIP_SHA256: &str =
    "e97e314cde8907ed0a99aebca43f569f9e1ddb0a04e995c37bd04c4acf202734";

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct HostConfig {
    pub database_url: String,
    pub direct_url: Option<String>,
    pub jwt_secret: String,
    pub port: u16,
    pub voice_mode: String, // "local" | "cloud"
    pub livekit_url: Option<String>,
    pub livekit_api_key: Option<String>,
    pub livekit_api_secret: Option<String>,
    pub cloudinary_cloud_name: Option<String>,
    pub cloudinary_api_key: Option<String>,
    pub cloudinary_api_secret: Option<String>,
    pub server_dir: Option<String>,
    pub locked_bundle_digest: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EnvStatus {
    pub node_available: bool,
    pub server_dir: Option<String>,
    pub server_built: bool,
    pub cloudflared_path: Option<String>,
    pub livekit_path: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HostStatus {
    pub running: bool,
    pub starting: bool,
    pub express_up: bool,
    pub livekit_up: bool,
    pub tunnel_url: Option<String>,
    pub local_url: Option<String>,
    pub upnp: Option<upnp::UpnpMapping>,
    pub logs: Vec<String>,
}

struct Runtime {
    running: bool,
    starting: bool,
    express_up: bool,
    livekit_up: bool,
    tunnel_url: Option<String>,
    local_url: Option<String>,
    upnp: Option<upnp::UpnpMapping>,
    logs: VecDeque<String>,
    server_child: Option<Child>,
    livekit_child: Option<Child>,
    tunnel_child: Option<Child>,
}

impl Default for Runtime {
    fn default() -> Self {
        Self {
            running: false,
            starting: false,
            express_up: false,
            livekit_up: false,
            tunnel_url: None,
            local_url: None,
            upnp: None,
            logs: VecDeque::with_capacity(MAX_LOGS),
            server_child: None,
            livekit_child: None,
            tunnel_child: None,
        }
    }
}

pub struct HostState {
    runtime: Arc<Mutex<Runtime>>,
}

impl HostState {
    fn snapshot(rt: &Runtime) -> HostStatus {
        HostStatus {
            running: rt.running,
            starting: rt.starting,
            express_up: rt.express_up,
            livekit_up: rt.livekit_up,
            tunnel_url: rt.tunnel_url.clone(),
            local_url: rt.local_url.clone(),
            upnp: rt.upnp.clone(),
            logs: rt.logs.iter().cloned().collect(),
        }
    }
}

async fn push_log(runtime: &Arc<Mutex<Runtime>>, app: &AppHandle, line: String) {
    let snapshot = {
        let mut rt = runtime.lock().await;
        if rt.logs.len() >= MAX_LOGS {
            rt.logs.pop_front();
        }
        rt.logs.push_back(line);
        HostState::snapshot(&rt)
    };
    let _ = app.emit("host:status", snapshot);
}

fn configure_hidden_command(cmd: &mut Command) {
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
}

fn config_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("host-config.json"))
}

fn bin_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("bin");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn runtime_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("runtime");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn find_in_path(exe: &str) -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path_var) {
        let candidate = dir.join(exe);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

fn find_cloudflared(app: &AppHandle) -> Option<PathBuf> {
    let exe = if cfg!(windows) { "cloudflared.exe" } else { "cloudflared" };
    if let Ok(bdir) = bin_dir(app) {
        let local = bdir.join(exe);
        if local.is_file() {
            return Some(local);
        }
    }
    if let Some(p) = find_in_path(exe) {
        return Some(p);
    }
    #[cfg(windows)]
    {
        for p in [
            r"C:\Program Files (x86)\cloudflared\cloudflared.exe",
            r"C:\Program Files\cloudflared\cloudflared.exe",
        ] {
            let pb = PathBuf::from(p);
            if pb.is_file() {
                return Some(pb);
            }
        }
    }
    None
}

fn find_livekit(app: &AppHandle) -> Option<PathBuf> {
    let exe = if cfg!(windows) { "livekit-server.exe" } else { "livekit-server" };
    if let Ok(bdir) = bin_dir(app) {
        let local = bdir.join(exe);
        if local.is_file() {
            return Some(local);
        }
    }
    find_in_path(exe)
}

fn strip_verbatim_prefix(path: PathBuf) -> PathBuf {
    #[cfg(windows)]
    {
        if let Some(s) = path.to_str() {
            if let Some(stripped) = s.strip_prefix(r"\\?\") {
                return PathBuf::from(stripped);
            }
        }
    }
    path
}

fn as_valid_server_dir(dir: &std::path::Path) -> Option<PathBuf> {
    let clean = strip_verbatim_prefix(dir.to_path_buf());
    if clean.join("package.json").is_file() {
        Some(clean)
    } else {
        None
    }
}

/// Resolve the `kaminari-server` directory from explicit override, Tauri v2 resource paths,
/// or ancestor directories when running from source / `target/`.
fn resolve_server_dir_from_roots(
    override_dir: Option<&str>,
    resource_dir: Option<PathBuf>,
    exe_dir: Option<PathBuf>,
    current_dir: Option<PathBuf>,
) -> Option<PathBuf> {
    if let Some(raw) = override_dir {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            let p = PathBuf::from(trimmed);
            if let Some(valid) = as_valid_server_dir(&p) {
                return Some(valid);
            }
            if let Some(valid) = as_valid_server_dir(&p.join("kaminari-server")) {
                return Some(valid);
            }
        }
    }

    // Tauri v2 bundles `"resources": ["resources/kaminari-server"]` under `<resource_dir>/resources/kaminari-server`.
    for root in [resource_dir.as_deref(), exe_dir.as_deref()].into_iter().flatten() {
        let clean_root = strip_verbatim_prefix(root.to_path_buf());
        for candidate in [
            clean_root.join("resources").join("kaminari-server"),
            clean_root.join("kaminari-server"),
        ] {
            if let Some(valid) = as_valid_server_dir(&candidate) {
                return Some(valid);
            }
        }
    }

    for start in [current_dir, exe_dir].into_iter().flatten() {
        let mut cur = strip_verbatim_prefix(start);
        for _ in 0..6 {
            if let Some(valid) = as_valid_server_dir(&cur.join("kaminari-server")) {
                return Some(valid);
            }
            if !cur.pop() {
                break;
            }
        }
    }
    None
}

fn find_server_dir(app: &AppHandle, override_dir: Option<&str>) -> Option<PathBuf> {
    let exe_dir = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()));
    resolve_server_dir_from_roots(
        override_dir,
        app.path().resource_dir().ok(),
        exe_dir,
        std::env::current_dir().ok(),
    )
}

fn check_node() -> bool {
    let mut cmd = std::process::Command::new("node");
    cmd.arg("-v").stdout(Stdio::null()).stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd.status().map(|s| s.success()).unwrap_or(false)
}

fn extract_trycloudflare_url(line: &str) -> Option<String> {
    let idx = line.find("https://")?;
    let rest = &line[idx..];
    let end = rest
        .find(|c: char| c.is_whitespace() || c == '"' || c == '\'' || c == ')')
        .unwrap_or(rest.len());
    let candidate = &rest[..end];
    if candidate.contains(".trycloudflare.com") {
        Some(candidate.trim_end_matches('/').to_string())
    } else {
        None
    }
}

fn random_hex(bytes: usize) -> String {
    let mut buf = vec![0u8; bytes];
    getrandom::getrandom(&mut buf).expect("OS CSPRNG unavailable");
    let mut out = String::with_capacity(bytes * 2);
    for b in buf {
        out.push_str(&format!("{b:02x}"));
    }
    out
}

fn verify_sha256(path: &std::path::Path, expected_hex: &str) -> Result<(), String> {
    use sha2::{Digest, Sha256};
    use std::io::Read;

    let mut file = std::fs::File::open(path).map_err(|e| format!("Failed to read file for verification: {e}"))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = file.read(&mut buf).map_err(|e| format!("Failed reading file for checksum: {e}"))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    let digest = hasher.finalize();
    let actual_hex: String = digest.iter().map(|b| format!("{b:02x}")).collect();
    if actual_hex != expected_hex.to_ascii_lowercase() {
        return Err(format!(
            "SHA-256 checksum mismatch (expected {expected_hex}, got {actual_hex}). Aborting install."
        ));
    }
    Ok(())
}

fn extract_livekit_exe(zip_path: &std::path::Path, dest_exe: &std::path::Path) -> Result<(), String> {
    let file = std::fs::File::open(zip_path).map_err(|e| format!("Failed to open LiveKit archive: {e}"))?;
    let mut archive = zip::ZipArchive::new(file).map_err(|e| format!("Invalid LiveKit zip archive: {e}"))?;

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| format!("Failed reading zip entry: {e}"))?;
        let Some(safe_path) = entry.enclosed_name() else {
            continue;
        };
        let is_target = safe_path
            .file_name()
            .and_then(|n| n.to_str())
            .map(|n| n.eq_ignore_ascii_case("livekit-server.exe"))
            .unwrap_or(false);
        if is_target && entry.is_file() {
            let mut out = std::fs::File::create(dest_exe)
                .map_err(|e| format!("Failed to create livekit-server.exe: {e}"))?;
            std::io::copy(&mut entry, &mut out)
                .map_err(|e| format!("Failed to extract livekit-server.exe: {e}"))?;
            return Ok(());
        }
    }
    Err("livekit-server.exe not found inside verified archive.".into())
}

fn spawn_log_reader<R>(
    reader: R,
    prefix: String,
    runtime: Arc<Mutex<Runtime>>,
    app: AppHandle,
    detect_tunnel: bool,
) where
    R: tokio::io::AsyncRead + Unpin + Send + 'static,
{
    tokio::spawn(async move {
        let mut lines = BufReader::new(reader).lines();
        while let Ok(Some(line)) = lines.next_line().await {
            let formatted = format!("[{prefix}] {line}");
            let found_url = if detect_tunnel {
                extract_trycloudflare_url(&line)
            } else {
                None
            };
            let snapshot = {
                let mut rt = runtime.lock().await;
                if let Some(url) = found_url {
                    rt.tunnel_url = Some(url);
                    rt.starting = false;
                }
                if rt.logs.len() >= MAX_LOGS {
                    rt.logs.pop_front();
                }
                rt.logs.push_back(formatted);
                HostState::snapshot(&rt)
            };
            let _ = app.emit("host:status", snapshot);
        }
    });
}

async fn stop_runtime(runtime: &Arc<Mutex<Runtime>>, app: &AppHandle) {
    let (s_child, lk_child, cf_child, upnp_info) = {
        let mut rt = runtime.lock().await;
        rt.running = false;
        rt.starting = false;
        rt.express_up = false;
        rt.livekit_up = false;
        rt.tunnel_url = None;
        rt.local_url = None;
        (
            rt.server_child.take(),
            rt.livekit_child.take(),
            rt.tunnel_child.take(),
            rt.upnp.take(),
        )
    };

    for child in [cf_child, s_child, lk_child].into_iter().flatten() {
        let mut c = child;
        let _ = c.kill().await;
    }

    if let Some(mapping) = upnp_info {
        upnp::unmap_voice_ports(&mapping, VOICE_TCP_PORT, VOICE_UDP_PORT).await;
    }

    push_log(runtime, app, "[host] Server stopped.".into()).await;
}

#[tauri::command]
fn load_saved_config(app: AppHandle) -> Result<Option<HostConfig>, String> {
    let path = config_file_path(&app)?;
    if !path.is_file() {
        return Ok(None);
    }
    let raw = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
    let cfg: HostConfig = serde_json::from_str(&raw).map_err(|e| e.to_string())?;
    Ok(Some(cfg))
}

#[tauri::command]
fn save_config(app: AppHandle, config: HostConfig) -> Result<(), String> {
    let path = config_file_path(&app)?;
    let raw = serde_json::to_string_pretty(&config).map_err(|e| e.to_string())?;
    std::fs::write(path, raw).map_err(|e| e.to_string())
}

#[tauri::command]
fn clear_config(app: AppHandle) -> Result<(), String> {
    let path = config_file_path(&app)?;
    if path.is_file() {
        std::fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn check_environment(app: AppHandle, server_dir: Option<String>) -> EnvStatus {
    let resolved_server = find_server_dir(&app, server_dir.as_deref());
    let server_built = resolved_server
        .as_ref()
        .map(|d| d.join("dist").join("index.js").is_file())
        .unwrap_or(false);

    EnvStatus {
        node_available: check_node(),
        server_dir: resolved_server.map(|p| p.to_string_lossy().to_string()),
        server_built,
        cloudflared_path: find_cloudflared(&app).map(|p| p.to_string_lossy().to_string()),
        livekit_path: find_livekit(&app).map(|p| p.to_string_lossy().to_string()),
    }
}

#[tauri::command]
async fn install_tool(
    app: AppHandle,
    state: State<'_, HostState>,
    tool: String,
) -> Result<String, String> {
    let bdir = bin_dir(&app)?;
    let runtime = state.runtime.clone();

    match tool.as_str() {
        "cloudflared" => {
            if !cfg!(windows) {
                return Err("Auto-download is currently implemented for Windows only.".into());
            }
            let target = bdir.join("cloudflared.exe");
            let temp_target = bdir.join("cloudflared.exe.download");
            push_log(&runtime, &app, "[setup] Downloading pinned cloudflared 2026.12.2...".into()).await;
            let mut cmd = Command::new("curl.exe");
            cmd.args(["-fsSL", CLOUDFLARED_URL, "-o"]).arg(&temp_target);
            configure_hidden_command(&mut cmd);
            let out = cmd.output().await.map_err(|e| e.to_string())?;
            if !out.status.success() {
                let _ = std::fs::remove_file(&temp_target);
                return Err(String::from_utf8_lossy(&out.stderr).to_string());
            }
            if let Err(e) = verify_sha256(&temp_target, CLOUDFLARED_SHA256) {
                let _ = std::fs::remove_file(&temp_target);
                return Err(e);
            }
            std::fs::rename(&temp_target, &target).map_err(|e| {
                let _ = std::fs::remove_file(&temp_target);
                format!("Failed to finalize cloudflared.exe: {e}")
            })?;
            push_log(&runtime, &app, "[setup] cloudflared.exe verified (SHA-256) and installed.".into()).await;
            Ok(target.to_string_lossy().to_string())
        }
        "livekit" => {
            if !cfg!(windows) {
                return Err("Auto-download is currently implemented for Windows only.".into());
            }
            let zip_path = bdir.join("livekit.zip.download");
            let exe_path = bdir.join("livekit-server.exe");
            push_log(&runtime, &app, "[setup] Downloading pinned LiveKit v1.14.1...".into()).await;
            let mut dl_cmd = Command::new("curl.exe");
            dl_cmd.args(["-fsSL", LIVEKIT_ZIP_URL, "-o"]).arg(&zip_path);
            configure_hidden_command(&mut dl_cmd);
            let dl_out = dl_cmd.output().await.map_err(|e| e.to_string())?;
            if !dl_out.status.success() {
                let _ = std::fs::remove_file(&zip_path);
                return Err(String::from_utf8_lossy(&dl_out.stderr).to_string());
            }
            if let Err(e) = verify_sha256(&zip_path, LIVEKIT_ZIP_SHA256) {
                let _ = std::fs::remove_file(&zip_path);
                return Err(e);
            }
            let extract_res = tokio::task::spawn_blocking({
                let zip_clone = zip_path.clone();
                let exe_clone = exe_path.clone();
                move || extract_livekit_exe(&zip_clone, &exe_clone)
            })
            .await
            .map_err(|e| format!("Extraction task failed: {e}"))?;
            let _ = std::fs::remove_file(&zip_path);
            extract_res?;

            push_log(&runtime, &app, "[setup] livekit-server.exe verified (SHA-256) and installed.".into()).await;
            Ok(exe_path.to_string_lossy().to_string())
        }
        _ => Err(format!("Unknown tool: {tool}")),
    }
}

#[tauri::command]
async fn run_db_migrations(
    app: AppHandle,
    state: State<'_, HostState>,
    database_url: String,
    direct_url: Option<String>,
    server_dir: Option<String>,
) -> Result<String, String> {
    let dir = find_server_dir(&app, server_dir.as_deref())
        .ok_or_else(|| "kaminari-server folder not found.".to_string())?;
    if !dir.join("package.json").is_file() {
        return Err("Selected server folder is missing package.json.".into());
    }
    let runtime = state.runtime.clone();
    push_log(&runtime, &app, "[db] Running Drizzle migrations...".into()).await;

    let npm_cmd = if cfg!(windows) { "npm.cmd" } else { "npm" };
    let mut cmd = Command::new(npm_cmd);
    cmd.args(["run", "db:migrate"])
        .current_dir(&dir)
        .env("DATABASE_URL", database_url.trim());
    if let Some(du) = direct_url.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        cmd.env("DIRECT_URL", du);
    }
    configure_hidden_command(&mut cmd);

    let out = cmd.output().await.map_err(|e| e.to_string())?;
    let combined = format!(
        "{}{}",
        String::from_utf8_lossy(&out.stdout),
        String::from_utf8_lossy(&out.stderr)
    );
    for line in combined.lines().filter(|l| !l.trim().is_empty()) {
        push_log(&runtime, &app, format!("[db] {line}")).await;
    }

    if !out.status.success() {
        return Err(combined);
    }
    Ok(combined)
}

#[tauri::command]
async fn start_host(
    app: AppHandle,
    state: State<'_, HostState>,
    config: HostConfig,
) -> Result<HostStatus, String> {
    let runtime = state.runtime.clone();
    {
        let rt = runtime.lock().await;
        if rt.running || rt.starting {
            return Err("Server is already running.".into());
        }
    }

    if config.database_url.trim().is_empty() || config.jwt_secret.trim().is_empty() {
        return Err("Database URL and JWT secret are required.".into());
    }

    let server_dir = find_server_dir(&app, config.server_dir.as_deref())
        .ok_or_else(|| "kaminari-server folder not found. Select it in Host Settings.".to_string())?;
    let cloudflared = find_cloudflared(&app)
        .ok_or_else(|| "cloudflared not found. Click Install Cloudflared first.".to_string())?;

    let port = if config.port == 0 { 3000 } else { config.port };
    let local_url = format!("http://127.0.0.1:{port}");
    let use_local_lk = config.voice_mode == "local";

    let mut lk_key = config.livekit_api_key.clone().unwrap_or_default();
    let mut lk_secret = config.livekit_api_secret.clone().unwrap_or_default();
    let mut lk_cloud_url = config.livekit_url.clone().unwrap_or_default();

    if !use_local_lk {
        let trimmed_url = lk_cloud_url.trim();
        if trimmed_url.is_empty() || lk_key.trim().is_empty() || lk_secret.trim().is_empty() {
            return Err("LiveKit Cloud URL, API Key, and API Secret are required for Cloud voice mode.".into());
        }
        if !trimmed_url.starts_with("wss://") && !trimmed_url.starts_with("https://") {
            return Err("LiveKit Cloud URL must start with wss:// or https://.".into());
        }
    }

    {
        let mut rt = runtime.lock().await;
        rt.starting = true;
        rt.running = true;
        rt.tunnel_url = None;
        rt.local_url = Some(local_url.clone());
        rt.logs.clear();
        let snap = HostState::snapshot(&rt);
        let _ = app.emit("host:status", snap);
    }

    if use_local_lk {
        let Some(lk_exe) = find_livekit(&app) else {
            stop_runtime(&runtime, &app).await;
            return Err("livekit-server.exe not found. Click Install LiveKit first or switch to LiveKit Cloud fallback.".into());
        };

        lk_key = format!("km_{}", random_hex(6));
        lk_secret = random_hex(24);
        let rdir = runtime_dir(&app)?;
        let yaml_path = rdir.join("livekit.yaml");
        let yaml = format!(
            "port: 7880\nbind_addresses:\n  - \"127.0.0.1\"\nrtc:\n  tcp_port: {VOICE_TCP_PORT}\n  udp_port: {VOICE_UDP_PORT}\n  use_external_ip: true\nkeys:\n  {lk_key}: {lk_secret}\n"
        );
        if let Err(e) = std::fs::write(&yaml_path, yaml) {
            stop_runtime(&runtime, &app).await;
            return Err(format!("Failed to write livekit.yaml: {e}"));
        }

        push_log(&runtime, &app, "[upnp] Mapping voice ports 7881/TCP and 7882/UDP...".into()).await;
        let mapping = upnp::map_voice_ports(VOICE_TCP_PORT, VOICE_UDP_PORT).await;
        push_log(&runtime, &app, format!("[upnp] {}", mapping.message)).await;

        let mut lk_cmd = Command::new(&lk_exe);
        lk_cmd
            .arg("--config")
            .arg(&yaml_path)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        configure_hidden_command(&mut lk_cmd);

        let mut lk_child = match lk_cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                stop_runtime(&runtime, &app).await;
                return Err(format!("Failed to start livekit-server: {e}"));
            }
        };

        if let Some(out) = lk_child.stdout.take() {
            spawn_log_reader(out, "livekit".into(), runtime.clone(), app.clone(), false);
        }
        if let Some(err) = lk_child.stderr.take() {
            spawn_log_reader(err, "livekit".into(), runtime.clone(), app.clone(), false);
        }

        let mut rt = runtime.lock().await;
        rt.livekit_child = Some(lk_child);
        rt.livekit_up = true;
        rt.upnp = Some(mapping);
        lk_cloud_url.clear();
    }

    // Build if dist/index.js is missing, otherwise run node dist/index.js directly
    let dist_entry = server_dir.join("dist").join("index.js");
    let use_dist = dist_entry.is_file();

    let mut srv_cmd = if use_dist {
        let mut c = Command::new("node");
        c.arg(&dist_entry);
        c
    } else {
        let mut c = Command::new("node");
        c.args(["--import", "tsx", "src/index.ts"]);
        c
    };

    srv_cmd
        .current_dir(&server_dir)
        .env("DATABASE_URL", config.database_url.trim())
        .env("JWT_SECRET", config.jwt_secret.trim())
        .env("PORT", port.to_string())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    if let Some(du) = config.direct_url.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        srv_cmd.env("DIRECT_URL", du);
    }
    if use_local_lk {
        srv_cmd
            .env("LIVEKIT_INTERNAL_URL", "http://127.0.0.1:7880")
            .env("LIVEKIT_API_KEY", &lk_key)
            .env("LIVEKIT_API_SECRET", &lk_secret);
    } else if !lk_cloud_url.trim().is_empty() {
        srv_cmd
            .env("LIVEKIT_URL", lk_cloud_url.trim())
            .env("LIVEKIT_API_KEY", lk_key.trim())
            .env("LIVEKIT_API_SECRET", lk_secret.trim());
    }
    if let (Some(cn), Some(ck), Some(cs)) = (
        config.cloudinary_cloud_name.as_deref().filter(|s| !s.trim().is_empty()),
        config.cloudinary_api_key.as_deref().filter(|s| !s.trim().is_empty()),
        config.cloudinary_api_secret.as_deref().filter(|s| !s.trim().is_empty()),
    ) {
        srv_cmd
            .env("CLOUDINARY_CLOUD_NAME", cn.trim())
            .env("CLOUDINARY_API_KEY", ck.trim())
            .env("CLOUDINARY_API_SECRET", cs.trim());
    }
    configure_hidden_command(&mut srv_cmd);

    let mut srv_child = match srv_cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            stop_runtime(&runtime, &app).await;
            return Err(format!("Failed to start kaminari-server: {e}"));
        }
    };

    if let Some(out) = srv_child.stdout.take() {
        spawn_log_reader(out, "server".into(), runtime.clone(), app.clone(), false);
    }
    if let Some(err) = srv_child.stderr.take() {
        spawn_log_reader(err, "server".into(), runtime.clone(), app.clone(), false);
    }

    let mut cf_cmd = Command::new(&cloudflared);
    cf_cmd
        .args(["tunnel", "--url", &local_url])
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    configure_hidden_command(&mut cf_cmd);

    let mut cf_child = match cf_cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            stop_runtime(&runtime, &app).await;
            return Err(format!("Failed to start cloudflared: {e}"));
        }
    };

    if let Some(out) = cf_child.stdout.take() {
        spawn_log_reader(out, "tunnel".into(), runtime.clone(), app.clone(), true);
    }
    if let Some(err) = cf_child.stderr.take() {
        spawn_log_reader(err, "tunnel".into(), runtime.clone(), app.clone(), true);
    }

    let snapshot = {
        let mut rt = runtime.lock().await;
        rt.server_child = Some(srv_child);
        rt.tunnel_child = Some(cf_child);
        rt.express_up = true;
        HostState::snapshot(&rt)
    };
    let _ = app.emit("host:status", snapshot.clone());
    Ok(snapshot)
}

#[tauri::command]
async fn stop_host(app: AppHandle, state: State<'_, HostState>) -> Result<HostStatus, String> {
    stop_runtime(&state.runtime, &app).await;
    let rt = state.runtime.lock().await;
    Ok(HostState::snapshot(&rt))
}

#[tauri::command]
async fn get_host_status(state: State<'_, HostState>) -> Result<HostStatus, String> {
    let rt = state.runtime.lock().await;
    Ok(HostState::snapshot(&rt))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let runtime = Arc::new(Mutex::new(Runtime::default()));
    let runtime_for_exit = runtime.clone();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(HostState { runtime })
        .setup(|app| {
            let show_i = MenuItem::with_id(app, "show", "Open Kaminari Server", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Stop & Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &quit_i])?;

            let mut tray = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Kaminari Server")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    "quit" => {
                        let handle = app.clone();
                        tauri::async_runtime::spawn(async move {
                            let state = handle.state::<HostState>();
                            stop_runtime(&state.runtime, &handle).await;
                            handle.exit(0);
                        });
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon().cloned() {
                tray = tray.icon(icon);
            }
            tray.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle().clone();
                let should_minimize = app
                    .state::<HostState>()
                    .runtime
                    .try_lock()
                    .map(|rt| rt.running)
                    .unwrap_or(false);
                if should_minimize {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            load_saved_config,
            save_config,
            clear_config,
            check_environment,
            install_tool,
            run_db_migrations,
            start_host,
            stop_host,
            get_host_status,
        ])
        .build(tauri::generate_context!())
        .expect("error while building kaminari-host")
        .run(move |app, event| {
            if let tauri::RunEvent::ExitRequested { .. } = event {
                let handle = app.clone();
                let rt = runtime_for_exit.clone();
                tauri::async_runtime::block_on(async move {
                    stop_runtime(&rt, &handle).await;
                });
            }
        });
}

#[cfg(test)]
mod tests {
    use super::resolve_server_dir_from_roots;
    use std::fs;
    use std::path::PathBuf;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn make_temp_dir(name: &str) -> PathBuf {
        let nonce = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("kaminari-host-test-{name}-{nonce}"));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn resolves_tauri_windows_resources_subfolder() {
        let root = make_temp_dir("resources-sub");
        let bundled = root.join("resources").join("kaminari-server");
        fs::create_dir_all(&bundled).unwrap();
        fs::write(bundled.join("package.json"), "{}").unwrap();

        let found = resolve_server_dir_from_roots(None, Some(root.clone()), None, None);
        assert_eq!(found, Some(bundled));

        let _ = fs::remove_dir_all(root);
    }

    #[test]
    fn resolves_explicit_override_and_parent_override() {
        let root = make_temp_dir("override");
        let srv = root.join("kaminari-server");
        fs::create_dir_all(&srv).unwrap();
        fs::write(srv.join("package.json"), "{}").unwrap();

        let direct = resolve_server_dir_from_roots(Some(srv.to_str().unwrap()), None, None, None);
        assert_eq!(direct, Some(srv.clone()));

        let parent = resolve_server_dir_from_roots(Some(root.to_str().unwrap()), None, None, None);
        assert_eq!(parent, Some(srv));

        let _ = fs::remove_dir_all(root);
    }
}
