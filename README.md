<div align="center">
  <img src="kaminari-web/public/logos/kaminari-bolt.png" alt="Kaminari Logo" width="84" />
  <h1>Kaminari</h1>
  <p><strong>Chat. Voice. Together.</strong></p>
  <p>
    A lightweight, self-hosted desktop chat, voice, and video communication platform where anyone in your group can take turns hosting — while everyone keeps one shared community, accounts, servers, channels, and message history.
  </p>
  <p>
    <a href="https://kaminari-app.vercel.app"><strong>Website</strong></a>
    &nbsp;·&nbsp;
    <a href="https://kaminari-app.vercel.app/downloads"><strong>Download Windows Installers (v0.2.0)</strong></a>
    &nbsp;·&nbsp;
    <a href="docs/HOSTING.md"><strong>Hosting Guide</strong></a>
    &nbsp;·&nbsp;
    <a href="CHANGELOG.md"><strong>Changelog</strong></a>
  </p>
</div>

---

## Overview

Traditional communication apps lock your community behind central cloud servers, while typical self-hosted tools break down when the single host PC goes offline. **Kaminari** splits hosting cleanly from persistence:

- **Anyone with a fast PC and connection can host** using **Kaminari Server**, a native Windows launcher that starts the backend API, local LiveKit voice engine, UPnP port forwarding, and a Cloudflare quick tunnel — with **no Docker required**.
- **Everyone connects through Kaminari** using the host's active link. When another person takes over hosting later, members paste the new link inside **Kaminari** (or on the built-in reconnect screen) and keep their exact session, friends, DMs, servers, and chat history.
- **Persistent shared state** lives in one shared PostgreSQL database (with optional Cloudinary media storage), while the host server itself stays lightweight and portable.

> **Official Website & Direct Windows Installers:** [kaminari-app.vercel.app](https://kaminari-app.vercel.app) ([Downloads](https://kaminari-app.vercel.app/downloads) · [Documentation](https://kaminari-app.vercel.app/docs))

---

## Screenshots

### Desktop Client — Servers, Channels, Voice Presence & Real-Time Chat
<p align="center">
  <img src="docs/screenshots/kaminari-chat.png" alt="Kaminari Desktop Client — Real-Time Messaging, Channels, Voice Presence, and Members" width="100%" />
</p>

*Server navigation, `#general` / `#clips` unread counters, live `General Voice` occupancy, consecutive 5-minute message grouping with day dividers, reply quoting, emoji reactions, inline Markdown, and role-grouped members.*

### Host Launcher & Seamless Host Switching

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/kaminari-server-dashboard.png" alt="Kaminari Server — Windows Host Launcher Dashboard" width="100%" />
      <p><strong>Kaminari Server (<code>kaminari-host</code>)</strong><br />One-click Windows host launcher managing Express API, local <code>livekit-server.exe</code>, UPnP mapping (<code>7881/TCP</code> &amp; <code>7882/UDP</code>), Cloudflare Quick Tunnel join link, and pre-locked group credentials (<code>Locked DB</code>).</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/kaminari-host-handoff.png" alt="Kaminari — Waiting for Host Server & One-Click Host Switching" width="100%" />
      <p><strong>In-App Host Handoff (<code>HostWaitScreen</code>)</strong><br />When an active host goes offline, connected members stay signed in and can auto-retry, click a recent host, or switch to tonight's new link immediately without losing context.</p>
    </td>
  </tr>
</table>

### Official Distribution Website (`kaminari-web`)

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/website-hero.png" alt="Kaminari Official Website Hero" width="100%" />
      <p><strong>Landing Page</strong> — Architecture overview, feature highlights, changelog, and setup documentation.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/website-downloads.png" alt="Kaminari Website — Windows Installer Download Center" width="100%" />
      <p><strong>Direct Distribution Center</strong> — One-click <code>.exe</code> and <code>.msi</code> downloads with file sizes and SHA-256 checksum verification.</p>
    </td>
  </tr>
</table>

---

## Architecture

```mermaid
flowchart LR
  C["Kaminari Desktop Client (Tauri 2 + React + LiveKit)"] -->|"HTTPS + Socket.io + WSS /livekit"| T["Cloudflare Quick Tunnel (trycloudflare.com)"]
  T -->|"Local HTTP & WS Proxy"| E["Kaminari Backend (Express 5 + Drizzle + Socket.io)"]
  H["Kaminari Server Launcher (Tauri 2 + Rust + UPnP)"] -->|"Starts & Monitors"| E
  H -->|"Starts Local Voice Engine"| LK["livekit-server.exe (7881/TCP + 7882/UDP)"]
  C <-->|"WebRTC Audio, Video & Screen"| LK
  E -->|"SQL & Migrations"| DB[("Shared Neon PostgreSQL")]
  E -->|"Media Uploads"| ST[("Cloudinary or Local /uploads")]
```

### Repository Structure

| Workspace | Role | Stack |
| :--- | :--- | :--- |
| [`kaminari/`](kaminari) | **Kaminari** desktop app used by every community member | Tauri 2, React 19, TypeScript, Tailwind CSS v4, Zustand, Socket.io Client, LiveKit Client |
| [`kaminari-host/`](kaminari-host) | **Kaminari Server** Windows host GUI (no Docker required) | Tauri 2, Rust process/UPnP orchestrator, React 19, AES-GCM encrypted group bundle support |
| [`kaminari-server/`](kaminari-server) | Backend API, real-time WebSocket hub, `/livekit` proxy, upload pipeline | Node.js 22, Express 5, Drizzle ORM, PostgreSQL (`pg`), Socket.io, LiveKit SDK, Multer |
| [`kaminari-web/`](kaminari-web) | Official website, docs, changelog, and direct Windows installer distribution | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion |
| [`docs/`](docs) | Self-hosting setup guide and product screenshots | Markdown, PNG screenshots |
| [`scripts/`](scripts) | Unified version syncing and release installer staging scripts | Node.js (`version.mjs`, `stage-installers.mjs`) |

---

## Core Features

- **Servers, Channels & Role Permissions**: Create servers, text/voice channels, invite codes (with listing and revocation), `ADMIN` and `MEMBER` roles, channel reordering, kicks, bans/unbans, ownership transfer, and synced unread counters across servers, channels, and DMs.
- **Voice, Video & Screen Sharing**: Low-latency WebRTC voice channels with camera video, screen sharing with focus view, input/output device selection, mute/deafen controls, and per-participant volume sliders.
- **Rich Chat Experience**: Consecutive 5-minute message grouping, day dividers (`Today`, `Yesterday`), cursor pagination, reply quoting, emoji reactions, Markdown formatting, live typing indicators, and an unread **"Jump to latest"** pill.
- **Pre-Upload Image Adjuster & Instant Sync**: Crop, zoom, pan, and 90-degree rotate avatars, server icons, and multi-image chat attachments before upload, with real-time `user:updated` propagation across cached chats and member lists.
- **Friends & Direct Messages**: Friend requests (`All`, `Pending`, `Outgoing`, `Blocked`), scoped mutual presence, direct messaging with edit/delete/attachments/reactions, and desktop system-tray minimize + background DM notifications.
- **Docker-Free Windows Hosting**: One-click binary installer for `cloudflared.exe` and `livekit-server.exe`, automatic UPnP forwarding (`7881/TCP`, `7882/UDP`), CGNAT detection with LiveKit Cloud fallback, and build-time encrypted credential locking (`VITE_LOCKED_HOST_BUNDLE`) so co-hosts never have to edit raw database strings.

---

## Getting Started (Windows)

### 1. Joining a Server (Members)
1. Download **`Kaminari`** (`.exe` or `.msi`) from [kaminari-app.vercel.app/downloads](https://kaminari-app.vercel.app/downloads) (or [GitHub Releases](https://github.com/lannwyd/kaminari/releases)).
2. If Windows SmartScreen appears (installers are currently unsigned), click **More info** -> **Run anyway**.
3. Paste the active host's `https://....trycloudflare.com` URL into **Server address**, test connection, and register or log in.
4. When a different friend hosts later, switch anytime from **Settings -> Host Connection** or directly on the offline wait screen without signing out.

### 2. Hosting for Your Group (Host)
1. Download **`Kaminari Server`** from [kaminari-app.vercel.app/downloads](https://kaminari-app.vercel.app/downloads).
2. If your group built a pre-locked installer (`VITE_LOCKED_HOST_BUNDLE`), unlock once with your shared **Group Passphrase**. Otherwise import a bundle or configure PostgreSQL + `JWT_SECRET` in **Admin Setup**.
3. Click **Install cloudflared** and **Install livekit-server** if prompted, then click **Start Server** and copy the `https://....trycloudflare.com` link to share.
4. For full Neon PostgreSQL setup, optional Cloudinary storage, encrypted bundle packing, and CGNAT LiveKit Cloud fallback steps, follow [docs/HOSTING.md](docs/HOSTING.md).

---

## Local Development

**Prerequisites:** Node.js `22+`, Rust stable toolchain (required for Tauri builds in `kaminari/` and `kaminari-host/`), and a PostgreSQL connection string (`DATABASE_URL`).

### 1. Backend Server (`kaminari-server/`)

Create `kaminari-server/.env` with `DATABASE_URL` and `JWT_SECRET` (plus optional `DIRECT_URL`, `PORT`, `LIVEKIT_*`, or `CLOUDINARY_*` keys), then run:

```powershell
cd kaminari-server
npm install
npm run db:migrate
npm run dev
```

### 2. Desktop Client (`kaminari/`)

```powershell
cd kaminari
npm install
npm run tauri dev
```

### 3. Host Launcher (`kaminari-host/`)

Optional — pack your shared config into a gitignored `.env.local` bundle for locked-DB testing (`VITE_LOCKED_HOST_BUNDLE`):

```powershell
cd kaminari-host
npm install
npm run bundle:pack
npm run tauri dev
```

### 4. Official Website (`kaminari-web/`)

```powershell
cd kaminari-web
npm install
npm run dev
```

Opens at `http://localhost:3005`.

---

## Verification, Versioning & Releases

All workspace versions are tracked from root [VERSION](VERSION) (`0.2.0`) and documented in [CHANGELOG.md](CHANGELOG.md).

```powershell
# Verify all 12 manifests match root VERSION
node scripts/version.mjs --check

# Verify staged Windows installers & SHA-256 manifest in kaminari-web
node scripts/stage-installers.mjs --check

# Bump VERSION and synchronize all packages
node scripts/version.mjs 0.3.0
```

CI checks run automatically on pushes/PRs to `main` via [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`version.mjs --check`, tests, builds, lint, and `cargo check`), and tagging `v*` triggers Windows `.exe` / `.msi` installer builds via [`.github/workflows/release.yml`](.github/workflows/release.yml).
