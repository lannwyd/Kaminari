# Kaminari

A lightweight, friend-hosted Discord-like chat, voice, and video app for a friend group—sharing one persistent database regardless of who hosts tonight.

- `kaminari/`: **Kaminari** desktop client (Tauri v2 + React)
- `kaminari-host/`: **Kaminari Server** GUI launcher app (Tauri v2 + React) to manage Express, local `livekit-server`, UPnP port forwarding, and `cloudflared`
- `kaminari-server/`: Express 5 + PostgreSQL (Drizzle) + Socket.io + LiveKit + Cloudinary backend

## Installing on Windows

1. Download the `.exe` or `.msi` installers from GitHub Releases:
   - **`Kaminari`** for everyone joining chat and voice.
   - **`Kaminari Server`** only for friends who take turns hosting.
2. Windows will show a warning ("Windows protected your PC") because the installers are not code-signed. Click **More info**, then **Run anyway**.
3. When a friend hosts tonight using **Kaminari Server**, copy their `https://....trycloudflare.com` link into **Server address**, click **Test**, and log in or register.
   - Because co-hosts share the same Neon database and `JWT_SECRET`, you can switch to a new host link anytime via **Settings -> Host Connection** without losing your session or data.

## Hosting the server

See [docs/HOSTING.md](docs/HOSTING.md) for setting up your shared **Neon** Postgres database, optional **Cloudinary** image uploads, and the **Kaminari Server** launcher app.

## Versioning & Releases

All three packages (`kaminari`, `kaminari-host`, and `kaminari-server`) are tracked together from root [VERSION](VERSION) and documented in [CHANGELOG.md](CHANGELOG.md).

```powershell
# Check version & verify all manifests match VERSION
node scripts/version.mjs --check

# Bump VERSION and sync package.json, package-lock.json, tauri.conf.json, and Cargo.toml files
node scripts/version.mjs 0.3.0
```

Tagging a release (`git tag -a v0.2.0 -m "Release v0.2.0"`) triggers [.github/workflows/release.yml](.github/workflows/release.yml) to build Windows `.msi` and `.exe` installers for both apps.
