# Changelog

All notable changes to **Kaminari** (Desktop Client), **Kaminari Server** (Host Launcher), and the **Kaminari Backend** are tracked in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-21

### Added
- **Unified version tracking**:
  - Root `VERSION` (`0.2.0`), zero-dependency `scripts/version.mjs` sync/check script (`--check`, `--sync`, `<semver>`), `CHANGELOG.md`, and CI sync enforcement.
  - Visible version display in Kaminari Settings, Login, and Wait screen, in Kaminari Server's header, and on backend `/health` + `/` responses.
- **Pre-locked Shared Host Architecture**:
  - Build-time encrypted Group Host Bundle (`kaminari-host/scripts/pack-bundle.mjs` / `VITE_LOCKED_HOST_BUNDLE`) so co-hosts only unlock once with the group passphrase while sharing the same Neon Postgres DB, `JWT_SECRET`, and Cloudinary settings.
  - Native Windows `Kaminari Server` GUI managing Express, local `livekit-server` + UPnP (`7881/TCP`, `7882/UDP`) or LiveKit Cloud fallback, `/livekit` WebSocket proxy over a single `cloudflared` tunnel, and tray lifecycle.
- **Resilient Reload & Host Handoff (`HostWaitScreen`)**:
  - In-app connecting/reloading screen when no host is active, allowing users to retry or switch to a new host URL mid-session without losing auth state.
- **Rich Chat UX & Media Tools**:
  - Pre-upload `ImageAdjustModal` for zooming, panning, rotating, and cropping avatars, server icons, and chat attachments before upload.
  - Consecutive message grouping within 5 minutes, date dividers (`Today`, `Yesterday`, formatted dates), smart auto-scroll with unread "Jump to latest" pill, and MRU in-memory `chatCache`.
  - Real-time `user:updated` socket propagation so avatar/username updates refresh across active chats, cached messages, members, DMs, and friends immediately.
- **Database Performance**:
  - Drizzle migration `0002_green_daimon_hellstrom.sql` adding indexes across `messages`, `direct_messages`, `attachments`, and `message_reactions`, paired with parallelized message history queries.

### Changed
- **Visual System & Typography**:
  - Restored violet dark/light theme palettes (`#0E0D16` / `#151421` / `#6650E6` dark, `#E7E5F5` light) paired with locally bundled `@fontsource-variable/plus-jakarta-sans` and `@fontsource-variable/jetbrains-mono`.
  - Replaced chat header `ScrollText` / placeholder branding with `Hash` channel icons, updated custom engraved lightning logos for both **Kaminari** and **Kaminari Server**, and tracked Windows icon changes in both `build.rs` scripts (`cargo:rerun-if-changed=icons`).

### Fixed
- Guarded duplicate LiveKit voice room joins via sequence tracking (`joinSeq`) when switching channels or mounts.
- Cleared stale authentication sessions cleanly on `401`/`404` responses when switching hosts or databases.

## [0.1.0] - 2026-12-20

### Added
- Initial friend-hosted Discord-like client (`kaminari`), host launcher (`kaminari-host`), and Express + Drizzle + Socket.io + LiveKit backend (`kaminari-server`).
- Account registration/login, servers, text/voice channels, direct messages, friend requests, roles/permissions, invites, database backup scripts, and GitHub Actions CI/Release workflows.

[Unreleased]: https://github.com/lannwyd/kaminari/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/lannwyd/kaminari/releases/tag/v0.2.0
[0.1.0]: https://github.com/lannwyd/kaminari/commits/399d083
