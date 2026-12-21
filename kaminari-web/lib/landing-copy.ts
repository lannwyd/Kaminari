export const LANDING_COPY = {
  navbar: {
    brand: "Kaminari",
    links: [
      { label: "Features", href: "/#features" },
      { label: "How It Works", href: "/#how-it-works" },
      { label: "Downloads", href: "/downloads" },
      { label: "Documentation", href: "/docs" },
    ],
    mobileGithubLabel: "GitHub Repository",
  },
  hero: {
    title: "Kaminari",
    taglinePrimary: "Chat. Voice.",
    taglineHighlight: "Together.",
    description:
      "A lightweight, self-hosted communication platform built for you and your friends. Keep your servers, messages, and community — all in one place.",
    primaryCta: "Download for Windows",
    secondaryCta: "View on GitHub",
  },
  previewWindow: {
    appName: "Kaminari",
    serverName: "Late Night",
    serverBadge: "LIVE",
    textChannelsHeading: "Text Channels",
    textChannels: [
      { name: "general", active: true, unread: null },
      { name: "clips", active: false, unread: "2" },
      { name: "watch-party", active: false, unread: null },
    ],
    voiceChannelsHeading: "Voice Channels",
    voiceChannelName: "General Voice",
    voiceParticipants: ["Ren", "Sora"],
    profileName: "Ren",
    profileStatus: "Online",
    dayDivider: "Today",
    messages: [
      {
        author: "Sora",
        initial: "S",
        time: "today at 21:14",
        replyTo: null,
        body: "Server is live on my fiber line — join link sent in DMs.",
        reaction: null,
      },
      {
        author: "Ren",
        initial: "R",
        time: "today at 21:15",
        replyTo: "@Sora",
        body: "Switched hosts without logging out. Hopping into General Voice.",
        reaction: "⚡ 3",
      },
      {
        author: "Mina",
        initial: "M",
        time: "today at 21:16",
        replyTo: null,
        body: "Audio is super clean, screen share is up too.",
        reaction: null,
      },
    ],
    voicePanelStatus: "Voice Connected",
    voicePanelChannel: "General Voice",
    voicePanelLatency: "18 ms",
    composerPlaceholder: "Message #general",
  },
  features: {
    headingLead: "Everything you need, nothing",
    headingHighlight: "you don't.",
    description:
      "Focused desktop chat and voice features built for fast daily hangouts — without bloat.",
    cards: [
      {
        id: "servers",
        title: "Servers, Channels & Roles",
        description:
          "Organize communities with text and voice channels, role permissions, invite codes, and synced unread counters.",
      },
      {
        id: "voice",
        title: "Voice, Video & Screen Share",
        description:
          "Join low-latency voice rooms with camera sharing, screen streaming, mute/deafen controls, and per-user volume sliders.",
      },
      {
        id: "media",
        title: "Image Editor & Live Sync",
        description:
          "Zoom, pan, rotate, and crop avatars, server icons, and multi-image attachments before sending — updating live across active chats.",
      },
      {
        id: "dms",
        title: "Friends, DMs & Presence",
        description:
          "Send friend requests, start direct messages, manage blocks, and track online or active voice status in real time.",
      },
    ],
  },
  architecture: {
    eyebrow: "FLEXIBLE HOSTING",
    headingLead: "Take turns hosting with",
    headingHighlight: "your friends.",
    description:
      "Whoever has the fastest network and hardware can host the server from their own PC, while everyone keeps the same accounts, servers, channels, and chat history.",
    nodes: [
      {
        id: "client",
        title: "Kaminari Desktop Client",
        subtitle: "Desktop App",
        detail: "Installed by every member for messaging, direct messages, and voice rooms.",
      },
      {
        id: "server",
        title: "Kaminari Server",
        subtitle: "Host Launcher",
        detail: "Run by whoever in your group has the fastest, most reliable connection.",
      },
      {
        id: "storage",
        title: "Shared Persistent Storage",
        subtitle: "External Database & Media",
        detail:
          "A single shared store keeps accounts, servers, and chat history synced across hosts.",
      },
    ],
    diagramFootnote:
      "Your group connects its own external storage — Kaminari never locks your history to a single host machine.",
    points: [
      "Best connection hosts.",
      "One shared persistent store.",
      "No permanently rented application server.",
    ],
  },
  finalCta: {
    heading: "Ready to join?",
    description: "Download Kaminari today and start chatting with your friends.",
    primaryCta: "Download for Windows",
    secondaryCta: "View on GitHub",
  },
  footer: {
    brand: "Kaminari",
    links: [
      { label: "Features", href: "/#features" },
      { label: "About", href: "/#how-it-works" },
      { label: "Downloads", href: "/downloads" },
      { label: "Documentation", href: "/docs" },
    ],
    githubLabel: "GitHub",
    copyright: "© 2026 Kaminari. A self-hosted communication platform.",
    changelogLabel: "Release History",
    openSourceLabel: "Open Source",
  },
} as const;
