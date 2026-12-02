# Hosting Kaminari on Windows

This guide explains how to run the Kaminari server on your Windows PC and make it reachable for friends over the internet.

---

## 1. Install the required tools

1. **Node.js (LTS)**: download and install from <https://nodejs.org>.
2. **PostgreSQL**: download and install from <https://www.postgresql.org/download/windows/>.
   - Remember the password you set for the `postgres` user.
   - Create a database named `kaminari` (using pgAdmin or `psql -U postgres -c "CREATE DATABASE kaminari;"`).
3. **cloudflared**: download the Windows installer or `cloudflared.exe` from <https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/>.

---

## 2. Set up the server

Open PowerShell inside the `kaminari-server` folder:

```powershell
npm install
copy .env.example .env
```

Open `.env` in Notepad and fill in your values:

- `DATABASE_URL`: example `postgresql://postgres:YOUR_PASSWORD@localhost:5432/kaminari`
- `JWT_SECRET`: any long random string (for example 32+ random characters)
- `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`: from your LiveKit Cloud project
- `PORT`: `3000` (or leave empty to use `3000`)

Run the database migrations, build, and test-start the server:

```powershell
npm run db:migrate
npm run build
npm start
```

You should see: `Server running at http://localhost:3000`.
Open `http://localhost:3000/health` in your browser and confirm it shows `{"ok":true}`.

---

## 3. Make the server reachable (Quick Tunnel)

With no domain name, use a free Cloudflare quick tunnel:

```powershell
cloudflared tunnel --url http://localhost:3000
```

Look for a line in the output like:

```text
https://random-words-here.trycloudflare.com
```

- Copy that `https://...trycloudflare.com` address and send it to your friends.
- Friends paste it into the **Server address** field on the Login or Register screen and click **Test**.
- Keep both the server window and the `cloudflared` window open while using Kaminari.
- **Important:** Every time you restart `cloudflared`, it gives a new random address. Friends must enter the new address when that happens.

> **Note on HTTPS:** Cloudflare quick tunnels always use `https://`, which works safely inside the Windows desktop app without mixed-content errors.

---

## 4. Keep the server running in the background (optional)

If you want the server to start automatically and stay running in the background on Windows:

### Option A: NSSM (Windows Service)

1. Download [NSSM](https://nssm.cc/download) and extract `nssm.exe`.
2. Open PowerShell **as Administrator**:

```powershell
nssm install KaminariServer "C:\Program Files\nodejs\node.exe" "dist\index.js"
nssm set KaminariServer AppDirectory "C:\path\to\kaminari\kaminari-server"
nssm start KaminariServer
```

3. For the quick tunnel, you can run `cloudflared` in a terminal window whenever you want to read the new random URL, or install it as a service and check its log file for the URL:

```powershell
nssm install KaminariTunnel "C:\Program Files (x86)\cloudflared\cloudflared.exe" "tunnel --url http://localhost:3000"
nssm set KaminariTunnel AppStderr "C:\path\to\kaminari\kaminari-server\tunnel.log"
nssm start KaminariTunnel
```

### Option B: pm2

```powershell
npm install -g pm2
cd "C:\path\to\kaminari\kaminari-server"
pm2 start dist/index.js --name kaminari-server
pm2 save
```

---

## 5. Later: fixed address with a domain (Named Tunnel)

If you buy a domain later and connect it to Cloudflare DNS:

```powershell
cloudflared tunnel login
cloudflared tunnel create kaminari
cloudflared tunnel route dns kaminari chat.yourdomain.com
cloudflared tunnel run --url http://localhost:3000 kaminari
```

Your server will always stay at `https://chat.yourdomain.com`, so friends never have to change the address.
