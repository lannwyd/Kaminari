export interface DocItem {
  id: string;
  title: string;
  summary: string;
  paragraphs: string[];
  bullets?: string[];
  codeBlock?: { label: string; code: string };
  note?: { label: string; text: string };
}

export interface DocCategory {
  id: string;
  title: string;
  description: string;
  items: DocItem[];
}

export const DOC_CATEGORIES: DocCategory[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    description: "Install Kaminari, register your account, and connect to tonight's host.",
    items: [
      {
        id: "what-is-kaminari",
        title: "What is Kaminari?",
        summary: "A friend-hosted desktop communication platform with a single shared database.",
        paragraphs: [
          "Kaminari gives friend groups a lightweight Discord-style desktop app without requiring a permanently rented application server.",
          "It separates the client app (Kaminari) from the Windows host launcher (Kaminari Server), while storing persistent accounts, servers, channels, messages, and friendships in an external Neon PostgreSQL database shared across co-hosts.",
        ],
        bullets: [
          "Kaminari — Tauri 2 + React desktop client for everyone joining chat, DMs, and voice.",
          "Kaminari Server — Windows GUI launcher for trusted friends taking turns hosting.",
          "kaminari-server — Express 5, Drizzle ORM, Socket.io, and LiveKit backend managed automatically by the launcher.",
        ],
      },
      {
        id: "installing-kaminari",
        title: "Installing Kaminari",
        summary: "Install the Windows desktop client (.exe or .msi) from the Downloads page.",
        paragraphs: [
          "Download either the NSIS setup executable (.exe) or Windows Installer (.msi) for Kaminari from the Downloads page or GitHub Releases.",
          "Current desktop installers are not code-signed. When Windows Defender SmartScreen displays \"Windows protected your PC\", click More info and then Run anyway to proceed with installation.",
        ],
      },
      {
        id: "creating-an-account",
        title: "Creating an Account",
        summary: "Verify your host link and register once across the shared group database.",
        paragraphs: [
          "Open Kaminari and paste the active https://....trycloudflare.com link shared by tonight's host into the Server address field. Click Test to confirm the backend is reachable, then navigate to Create account.",
          "Because every trusted co-host points to the same PostgreSQL database and JWT signing key, you only create your account once.",
        ],
        bullets: [
          "Username: 3 to 32 characters (letters, numbers, underscores).",
          "Email: Valid email address stored uniquely for login.",
          "Password: 6 to 72 characters, hashed on the server with bcrypt.",
        ],
      },
      {
        id: "connecting-to-a-host",
        title: "Connecting to a Host",
        summary: "Switch between co-host URLs anytime without logging out.",
        paragraphs: [
          "Each time Kaminari Server launches a tunnel, Cloudflare assigns a fresh https://....trycloudflare.com address. Paste the active link on the Login screen or inside the app under Settings -> Host Connection.",
          "If the current host goes offline while you are signed in, Kaminari keeps your session active and displays the Waiting for host server screen where you can retry or paste the next host's link directly.",
        ],
      },
    ],
  },
  {
    id: "hosting",
    title: "Hosting",
    description: "Run Kaminari Server on Windows so friends can connect from anywhere.",
    items: [
      {
        id: "what-is-kaminari-server",
        title: "What is Kaminari Server?",
        summary: "A native Windows GUI launcher — no Docker or manual terminal orchestration required.",
        paragraphs: [
          "Kaminari Server wraps four runtime responsibilities into one desktop dashboard: running the Node.js kaminari-server API/WebSocket backend, starting a local livekit-server instance, attempting UPnP router port mapping (7881/TCP and 7882/UDP), and opening a cloudflared HTTPS/WebSocket tunnel.",
          "Make sure Node.js is installed on the hosting Windows PC before starting the server.",
        ],
      },
      {
        id: "initial-host-setup",
        title: "Initial Host Setup",
        summary: "One-time setup performed by your group creator using Neon and optional Cloudinary.",
        paragraphs: [
          "Create a free PostgreSQL database on Neon (https://neon.tech) and copy the pooled DATABASE_URL (and optionally direct DIRECT_URL). If you want avatars, server icons, and chat attachments to remain available regardless of which friend hosts next, create a free Cloudinary account (https://cloudinary.com); otherwise uploads are saved locally in kaminari-server/uploads/.",
          "Configure kaminari-server/.env, apply Drizzle SQL migrations once, and optionally generate a locked host bundle so co-hosts do not need raw database credentials.",
        ],
        codeBlock: {
          label: "Apply migrations & pack encrypted group bundle",
          code: "cd kaminari-server\nnpm run db:migrate\n\ncd ../kaminari-host\nnpm run bundle:pack",
        },
      },
      {
        id: "configuring-the-shared-database",
        title: "Configuring the Shared Database",
        summary: "Every co-host must use the same DATABASE_URL and JWT_SECRET.",
        paragraphs: [
          "In unbundled developer builds, open the Admin Setup tab in Kaminari Server to enter your Neon DATABASE_URL, optional DIRECT_URL, shared JWT_SECRET, and optional Cloudinary credentials, then click Save Configuration (or Export Bundle to share an AES-256-GCM encrypted kaminari-host-v1:... string).",
          "In locked release builds (VITE_LOCKED_HOST_BUNDLE), the shared Neon URL, JWT key, and Cloudinary configuration are baked into the encrypted bundle at build time and hidden from the UI.",
        ],
      },
      {
        id: "unlocking-the-host-launcher",
        title: "Unlocking the Host Launcher",
        summary: "Enter the Group Passphrase once to unlock a locked Kaminari Server build.",
        paragraphs: [
          "Locked builds display the Unlock Kaminari Server screen on first launch. Enter the Group Passphrase chosen by your group admin and click Unlock Server.",
          "Your decrypted host configuration is cached locally for future launches, while machine-specific preferences (port, Voice Mode, server folder override) remain editable under Host Settings.",
        ],
      },
      {
        id: "starting-the-server",
        title: "Starting the Server",
        summary: "Install cloudflared and livekit-server in one click, then press Start Server.",
        paragraphs: [
          "On the Dashboard tab, check the environment indicators at the bottom. If cloudflared or livekit-server is missing, click Install cloudflared and Install livekit-server to download the official binaries into app data automatically.",
          "Click Start Server and monitor Live Logs until API, Voice, and Tunnel all report connected.",
        ],
      },
      {
        id: "sharing-the-join-link",
        title: "Sharing the Join Link",
        summary: "Copy the generated trycloudflare.com URL and minimize safely to tray.",
        paragraphs: [
          "Once cloudflared registers the quick tunnel, the Join Link bar displays your https://....trycloudflare.com URL. Click Copy and send it to your friends.",
          "Closing the Kaminari Server window while hosting minimizes it cleanly to the Windows system tray. Right-click the tray icon and click Stop & Quit when you are finished.",
        ],
      },
      {
        id: "switching-between-hosts",
        title: "Switching Between Hosts",
        summary: "Hand off hosting duty between friends without losing active accounts or history.",
        paragraphs: [
          "Host A clicks Stop Server when stepping away. Host B opens Kaminari Server on their PC, clicks Start Server, and shares their new trycloudflare.com link.",
          "Friends already logged into Kaminari keep their JWT session valid because both hosts share the same JWT_SECRET and Neon database — switching via the Wait screen or Settings -> Host Connection immediately resyncs chats, friends, and servers.",
        ],
      },
      {
        id: "cgnat-and-livekit-cloud-fallback",
        title: "CGNAT and LiveKit Cloud Fallback",
        summary: "Use LiveKit Cloud credentials if your ISP blocks direct WebRTC UDP/TCP ports.",
        paragraphs: [
          "Kaminari Server runs local livekit-server by default, proxying signaling over /livekit through the same Cloudflare tunnel and mapping media ports 7881/TCP and 7882/UDP via UPnP.",
          "If your Dashboard reports CGNAT detected or friends cannot hear voice audio behind strict NAT, open Host Settings, change Voice Mode to LiveKit Cloud Fallback, and enter your LiveKit Cloud URL, API key, and API secret.",
        ],
      },
    ],
  },
  {
    id: "application-usage",
    title: "Application Usage",
    description: "Using servers, text & voice channels, DMs, friends, media cropping, and settings.",
    items: [
      {
        id: "creating-servers",
        title: "Creating Servers",
        summary: "Launch a new server with a custom icon or join via an invite code.",
        paragraphs: [
          "Click the + button in the left server rail to open Create a Server. Enter a server name and optionally select an image file, which opens the built-in Image Adjust editor for zoom, pan, rotate, and crop before upload.",
          "You can also click the Explore / Join icon in the server rail to join an existing community using an invite code generated from InviteModal.",
        ],
      },
      {
        id: "managing-channels",
        title: "Managing Channels",
        summary: "Organize Text (#) and Voice channels with role permissions.",
        paragraphs: [
          "Server owners and admins can click + next to Text Channels or Voice Channels in the channel sidebar to add new rooms.",
          "Text channels support real-time updates across connected members, while deleting a voice channel cleanly closes its active LiveKit room.",
        ],
      },
      {
        id: "sending-messages",
        title: "Sending Messages",
        summary: "Markdown formatting, replies, emoji reactions, and cropped image attachments.",
        paragraphs: [
          "Send formatted messages in any text channel or DM, reply to earlier messages, react with quick emojis, edit, or delete your messages. Consecutive messages sent within 5 minutes by the same user group cleanly beneath date dividers.",
          "Attach up to 4 images per message (PNG, JPEG, GIF, or WebP, max 5 MB each) and optionally crop or rotate them before sending.",
        ],
      },
      {
        id: "adding-friends",
        title: "Adding Friends",
        summary: "Send friend requests, track live online presence, and open Direct Messages.",
        paragraphs: [
          "Click the Kaminari home button at the top of the server rail to open Friends & Direct Messages. Send a friend request by username, accept or decline incoming requests, or block accounts.",
          "Online status is synchronized in real time across accepted friends and co-members in shared servers.",
        ],
      },
      {
        id: "using-voice-channels",
        title: "Using Voice Channels",
        summary: "Join LiveKit WebRTC rooms with audio, webcam, screen share, and per-user volume.",
        paragraphs: [
          "Click any voice channel to join its LiveKit room. The compact VoiceBar at the bottom of the channel sidebar gives instant Mute, Deafen, and Disconnect controls even while browsing text channels.",
          "Clicking the active voice bar opens the full voice stage with participant tiles, camera toggle, screen share, and per-participant playback volume sliders.",
        ],
      },
      {
        id: "managing-profile-settings",
        title: "Managing Profile Settings",
        summary: "Customize your avatar, theme, audio devices, and active host connection.",
        paragraphs: [
          "Open Settings from your MiniProfile bar in the lower-left corner. Under Account, update your username, change your password, or crop and upload a new avatar (which propagates live via user:updated to active chats).",
          "Use Appearance to switch between System, Dark, and Light themes, Voice & Audio to pick microphone and output devices, and Host Connection to test or switch host links.",
        ],
      },
    ],
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    description: "Resolve common host, tunnel, voice, database, and startup issues.",
    items: [
      {
        id: "cannot-connect-to-host",
        title: "Cannot Connect to Host",
        summary: "Verify the active trycloudflare.com URL and check host status.",
        paragraphs: [
          "Cloudflare Quick Tunnels rotate their URL every time Kaminari Server restarts the tunnel. Ask tonight's host to copy the current Join Link directly from their Dashboard and test it using Settings -> Host Connection -> Test.",
          "You can also visit https://<host-url>/health in a browser — a healthy server responds with {\"ok\":true}.",
        ],
      },
      {
        id: "cloudflare-tunnel-issues",
        title: "Cloudflare Tunnel Issues",
        summary: "Wait for connectivity pre-checks or check firewall/QUIC restrictions.",
        paragraphs: [
          "After clicking Start Server, cloudflared runs DNS, QUIC (UDP), and HTTP/2 (TCP) pre-checks against Cloudflare edge before printing your public trycloudflare.com URL.",
          "If the tunnel stays in Connecting..., inspect Live Logs inside Kaminari Server and ensure Windows Firewall allows outbound connections from cloudflared.exe.",
        ],
      },
      {
        id: "livekit-voice-problems",
        title: "LiveKit Voice Connection Problems",
        summary: "Handle missing UPnP or CGNAT restrictions using manual port forwarding or Cloud fallback.",
        paragraphs: [
          "Local voice relies on Express /livekit signaling plus media ports 7881/TCP and 7882/UDP. If your router disables UPnP, Kaminari Server logs \"No UPnP router found. Forward 7881/TCP and 7882/UDP manually or use LiveKit Cloud fallback.\"",
          "If your ISP places your connection behind CGNAT, port forwarding will not reach external peers — switch Voice Mode to LiveKit Cloud Fallback in Host Settings.",
        ],
      },
      {
        id: "database-connection-problems",
        title: "Database Connection Problems",
        summary: "Confirm Neon SSL parameters, apply Drizzle migrations, and avoid db:push.",
        paragraphs: [
          "Remote PostgreSQL URLs (including Neon) require SSL enabled in DATABASE_URL (e.g. ?sslmode=require). Check /health?db=1 to verify database reachability (SELECT 1).",
          "Always run npm run db:migrate inside kaminari-server rather than drizzle-kit push when updating schemas on an existing database. Backup utilities (scripts/backup.ps1 and scripts/backup.sh) are documented in docs/DATABASE.md.",
        ],
      },
      {
        id: "application-startup-problems",
        title: "Application Startup Problems",
        summary: "Check Node.js availability, local port collisions, and SmartScreen prompts.",
        paragraphs: [
          "On Windows, SmartScreen warns on first launch because the Kaminari and Kaminari Server installers are not code-signed — choose More info -> Run anyway.",
          "Inside Kaminari Server, ensure the Node.js indicator on Dashboard is green. If Express fails to bind to port 3000 because another local service is running, change Port under Host Settings before starting.",
        ],
      },
    ],
  },
];
