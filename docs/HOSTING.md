# Hosting Kaminari (Friend-Hosted Stack on Free Services)

Kaminari lets any trusted friend in your group host a session from their Windows PC using the **Kaminari Server** launcher (`kaminari-host/`), while keeping everyone's accounts, servers, friends, and chat history in **one shared Neon PostgreSQL database**.

---

## 1. Free External Services (No Credit Card Required)

1. **Neon Postgres (Shared Database)**:
   - Create a free Neon project (<https://neon.tech>).
   - Copy the pooled `DATABASE_URL` (and optionally the direct `DIRECT_URL` for Drizzle migrations).
2. **Cloudinary (Optional Shared Image Storage)**:
   - Create a free Cloudinary account (<https://cloudinary.com>) for avatars, server icons, and chat images (25 credits/month free, no card).
   - If omitted, `kaminari-server` stores uploaded images locally in `kaminari-server/uploads/`.
3. **LiveKit Voice**:
   - **Default (Local)**: **Kaminari Server** downloads and runs `livekit-server.exe` locally with UPnP (`7881/TCP`, `7882/UDP`) and proxies signaling over `/livekit` on the same `cloudflared` tunnel.
   - **Fallback (CGNAT hosts)**: If a host's ISP uses CGNAT and blocks incoming voice UDP/TCP, switch **Voice Mode** to **LiveKit Cloud Fallback** and paste your free LiveKit Cloud credentials.

---

## 2. Locking the Shared Neon DB into `Kaminari Server`

To make sure the database **never changes** between hosts (only the host server machine rotates), lock your shared Neon `DATABASE_URL`, shared `JWT_SECRET`, and optional Cloudinary keys into an encrypted build-time bundle:

1. Fill in `kaminari-server/.env` with your Neon `DATABASE_URL` (and optional `DIRECT_URL`, `CLOUDINARY_*`), then push schema migrations once:
   ```powershell
   cd kaminari-server
   npm run db:migrate
   ```
2. Generate the encrypted Group Bundle (`kaminari-host-v1:...`) using a strong **Group Passphrase** (recommend 10+ characters):
   ```powershell
   cd ../kaminari-host
   npm run bundle:pack
   ```
   - This writes gitignored `kaminari-host/.env.local` with `VITE_LOCKED_HOST_BUNDLE=...` for local builds and prints the encrypted string.
   - For GitHub Releases (`.github/workflows/release.yml`), add that encrypted string as repository secret `KAMINARI_HOST_BUNDLE`. Never commit `.env`, `.env.local`, or the passphrase.

---

## 3. Launching with the `Kaminari Server` App (No Docker Needed)

1. Open **Kaminari Server** (`kaminari-host`):
   - **Locked builds (`VITE_LOCKED_HOST_BUNDLE` set)**: On first launch, enter the **Group Passphrase** once to unlock. Database credentials are locked and hidden—no DB editing UI is shown.
   - **Unbundled dev builds (no `.env.local` / secret)**: Use **Import Bundle** or **Admin Setup** to supply config locally or export a `kaminari-host-v1:...` bundle.
2. On **Dashboard**:
   - Click **Install cloudflared** and **Install livekit-server** if prompted (one-time native Windows download; no Docker required).
   - Click **Start Server**, wait a few seconds for the `https://....trycloudflare.com` link, and click **Copy Link** to share with friends.
   - In **Host Settings** (optional), each host can adjust only local port, Voice Mode (local vs LiveKit Cloud fallback for CGNAT), or server folder override.
   - Closing the window while running minimizes it to the system tray; use the tray menu **Stop & Quit** to shut down cleanly.
3. **Switching hosts**: Host A clicks **Stop Server**; Host B starts **Kaminari Server** and shares their new `trycloudflare.com` link. Friends in **Kaminari** paste it in **Settings -> Host Connection -> Switch Host Server** and keep all accounts, servers, DMs, and history intact.

---

## 4. Running Backend from CLI (Optional Dev)

Inside `kaminari-server/`:

```powershell
npm install
copy .env.example .env
# Fill DATABASE_URL, JWT_SECRET, and optional LIVEKIT_* / CLOUDINARY_*
npm run db:migrate
npm run dev
```

For local `cloudflared` tunneling from CLI:

```powershell
cloudflared tunnel --url http://localhost:3000
```
