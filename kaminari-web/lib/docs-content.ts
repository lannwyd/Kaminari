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
    description: "Install Kaminari, register your account, and connect to the active host.",
    items: [
      {
        id: "what-is-kaminari",
        title: "What is Kaminari?",
        summary: "A self-hosted desktop communication platform with shared persistent data.",
        paragraphs: [
          "Kaminari gives groups a lightweight desktop app for real-time chat, voice, and video without needing a permanently rented application server.",
          "It separates the desktop client (Kaminari) from the Windows host launcher (Kaminari Server), while storing persistent accounts, servers, channels, messages, and friendships in one shared external database so any designated host can take over.",
        ],
        bullets: [
          "Kaminari — Desktop client for everyone joining chat, DMs, and voice calls.",
          "Kaminari Server — Windows launcher run by whoever in the group has the fastest connection.",
        ],
      },
      {
        id: "installing-kaminari",
        title: "Installing Kaminari",
        summary: "Install the Windows desktop client (.exe or .msi) from the Downloads page.",
        paragraphs: [
          "Download either the setup executable (.exe) or Windows Installer (.msi) for Kaminari from the Downloads page.",
          "Current desktop installers are not code-signed. When Windows Defender SmartScreen displays \"Windows protected your PC\", click More info and then Run anyway to proceed with installation.",
        ],
      },
      {
        id: "creating-an-account",
        title: "Creating an Account",
        summary: "Verify the active host link and register once across the shared database.",
        paragraphs: [
          "Open Kaminari and paste the active https:// join link shared by tonight's host into the Server address field. Click Test to confirm the server is reachable, then navigate to Create account.",
          "Because every host in your group connects to the same database and signing key, you only create your account once.",
        ],
        bullets: [
          "Username: 3 to 32 characters (letters, numbers, underscores).",
          "Email: Valid email address stored uniquely for login.",
          "Password: 6 to 72 characters.",
        ],
      },
      {
        id: "connecting-to-a-host",
        title: "Connecting to a Host",
        summary: "Switch between host URLs anytime without logging out.",
        paragraphs: [
          "Each time Kaminari Server launches a tunnel, it generates a fresh public https:// address. Paste the active link on the Login screen or inside the app under Settings -> Host Connection.",
          "If the current host goes offline while you are signed in, Kaminari keeps your session active and displays the Waiting for host server screen where you can retry or paste the next host's link directly.",
        ],
      },
    ],
  },
  {
    id: "hosting",
    title: "Hosting",
    description: "Run Kaminari Server from the fastest machine so members can connect from anywhere.",
    items: [
      {
        id: "what-is-kaminari-server",
        title: "What is Kaminari Server?",
        summary: "A native Windows GUI launcher — no container tooling or manual orchestration required.",
        paragraphs: [
          "Kaminari Server wraps the application backend, local voice runtime, automatic UPnP router port mapping (7881/TCP and 7882/UDP), and public tunneling into a single Windows control panel.",
          "Whoever in your group has the best network bandwidth and hardware can run Kaminari Server for the session.",
        ],
      },
      {
        id: "initial-host-setup",
        title: "Initial Host Setup",
        summary: "One-time database and group bundle preparation by your group administrator.",
        paragraphs: [
          "Provision a shared PostgreSQL database (DATABASE_URL) and optionally configure shared image storage so avatars, server icons, and chat attachments remain available regardless of who hosts next.",
          "Apply database migrations once and optionally pack an encrypted Group Host Bundle so designated hosts never handle raw database secrets.",
        ],
        codeBlock: {
          label: "Apply migrations & pack encrypted group bundle",
          code: "cd kaminari-server\nnpm run db:migrate\n\ncd ../kaminari-host\nnpm run bundle:pack",
        },
      },
      {
        id: "configuring-the-shared-database",
        title: "Configuring the Shared Database",
        summary: "Every host machine points to the same database and signing key.",
        paragraphs: [
          "In unbundled developer builds, open the Admin Setup tab in Kaminari Server to enter your DATABASE_URL, optional DIRECT_URL, shared JWT_SECRET, and optional media storage credentials, then save or export an encrypted bundle string.",
          "In pre-locked release builds, database and shared secrets are sealed into the build and hidden from the host interface.",
        ],
      },
      {
        id: "unlocking-the-host-launcher",
        title: "Unlocking the Host Launcher",
        summary: "Enter the Group Passphrase once to unlock a locked Kaminari Server build.",
        paragraphs: [
          "Locked builds display the Unlock Kaminari Server screen on first launch. Enter the Group Passphrase and click Unlock Server.",
          "Machine-specific preferences (local port, voice fallback settings, server directory override) remain editable under Host Settings.",
        ],
      },
      {
        id: "starting-the-server",
        title: "Starting the Server",
        summary: "Install the required host tools in one click, then press Start Server.",
        paragraphs: [
          "On the Dashboard tab, check the status indicators. If either the tunnel or local voice binary is missing, click the install buttons on the Dashboard to download them automatically into app data.",
          "Click Start Server and monitor Live Logs until API, Voice, and Tunnel all report connected.",
        ],
      },
      {
        id: "sharing-the-join-link",
        title: "Sharing the Join Link",
        summary: "Copy the generated join link and minimize safely to tray.",
        paragraphs: [
          "Once the tunnel registers, the Join Link bar displays your active https:// address. Click Copy and share it with your members.",
          "Closing the Kaminari Server window while hosting minimizes it cleanly to the Windows system tray. Right-click the tray icon and click Stop & Quit when you are finished.",
        ],
      },
      {
        id: "switching-between-hosts",
        title: "Switching Between Hosts",
        summary: "Hand off hosting duty between fast connections without losing history.",
        paragraphs: [
          "Host A clicks Stop Server when stepping away. Host B opens Kaminari Server on their PC, clicks Start Server, and shares their new join link.",
          "Connected users keep their session active because both hosts share the same signing key and database — switching via the Wait screen or Settings -> Host Connection immediately resyncs chats, friends, and servers.",
        ],
      },
      {
        id: "cgnat-and-cloud-voice-fallback",
        title: "CGNAT & Cloud Voice Fallback",
        summary: "Switch to cloud voice relay if your ISP blocks direct WebRTC UDP/TCP ports.",
        paragraphs: [
          "By default, Kaminari Server runs local voice and attempts UPnP port mapping for 7881/TCP and 7882/UDP.",
          "If your Dashboard warns CGNAT detected or remote participants cannot hear voice audio behind strict NAT, open Host Settings, change Voice Mode to Cloud Fallback, and supply external voice relay credentials.",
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
          "You can also click the Explore / Join icon in the server rail to join an existing server with an invite code.",
        ],
      },
      {
        id: "managing-channels",
        title: "Managing Channels",
        summary: "Organize Text (#) and Voice channels with role permissions.",
        paragraphs: [
          "Server owners and admins can click + next to Text Channels or Voice Channels in the channel sidebar to create new rooms.",
          "Text channels sync in real time across connected members, and deleting a voice channel closes active sessions automatically.",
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
          "Online status updates in real time across accepted friends and co-members in shared servers.",
        ],
      },
      {
        id: "using-voice-channels",
        title: "Using Voice Channels",
        summary: "Join voice rooms with audio, webcam, screen share, and per-user volume.",
        paragraphs: [
          "Click any voice channel to join the call. The compact Voice Bar at the bottom of the channel sidebar gives instant Mute, Deafen, and Disconnect controls even while browsing text channels.",
          "Clicking the active voice bar opens the full voice view with participant tiles, camera toggle, screen share, and per-participant playback volume sliders.",
        ],
      },
      {
        id: "managing-profile-settings",
        title: "Managing Profile Settings",
        summary: "Customize your avatar, theme, audio devices, and active host connection.",
        paragraphs: [
          "Open Settings from your profile bar in the lower-left corner. Under Account, update your username, change your password, or crop and upload a new avatar — which updates immediately across active chats.",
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
        summary: "Verify the active join link and check host availability.",
        paragraphs: [
          "Public quick tunnel links rotate whenever Kaminari Server restarts the tunnel. Ask the active host to copy the latest Join Link directly from their Dashboard and test it under Settings -> Host Connection -> Test.",
          "You can also visit https://<host-url>/health in a browser — a healthy server responds with {\"ok\":true}.",
        ],
      },
      {
        id: "tunnel-connection-issues",
        title: "Tunnel Connection Issues",
        summary: "Wait for connectivity pre-checks or allow outbound firewall traffic.",
        paragraphs: [
          "After clicking Start Server, the tunnel helper runs DNS and protocol pre-checks before printing your public join link.",
          "If the tunnel stays in Connecting..., inspect Live Logs inside Kaminari Server and verify Windows Firewall permits outbound connections.",
        ],
      },
      {
        id: "voice-connection-problems",
        title: "Voice Connection Problems",
        summary: "Handle missing UPnP or CGNAT restrictions using port forwarding or Cloud fallback.",
        paragraphs: [
          "Local voice relies on signaling over the tunnel plus media ports 7881/TCP and 7882/UDP. If your router disables UPnP, forward 7881/TCP and 7882/UDP manually.",
          "If your ISP uses CGNAT, port forwarding cannot reach external peers — switch Voice Mode to Cloud Fallback in Host Settings.",
        ],
      },
      {
        id: "database-connection-problems",
        title: "Database Connection Problems",
        summary: "Confirm SSL parameters, apply migrations, and avoid destructive pushes.",
        paragraphs: [
          "Remote PostgreSQL URLs require SSL enabled in DATABASE_URL (e.g. ?sslmode=require). Check /health?db=1 to verify database connectivity.",
          "Always run npm run db:migrate inside kaminari-server when applying schema updates, and see docs/DATABASE.md for backup and restore scripts.",
        ],
      },
      {
        id: "application-startup-problems",
        title: "Application Startup Problems",
        summary: "Check local runtime availability, port collisions, and SmartScreen prompts.",
        paragraphs: [
          "On Windows, SmartScreen warns on first launch because the Kaminari and Kaminari Server installers are not code-signed — choose More info -> Run anyway.",
          "Inside Kaminari Server, verify the host environment indicators on Dashboard are green. If port 3000 is already occupied locally, change Port under Host Settings before starting.",
        ],
      },
    ],
  },
];
