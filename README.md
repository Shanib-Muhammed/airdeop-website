# AirDrop Web

A browser-based AirDrop-style file transfer app for iPhone, Android and Windows.

## Architecture

- **Vercel** hosts the static website.
- **Render** hosts a tiny WebSocket signaling service. It keeps six-digit pairing rooms in memory only.
- **WebRTC DataChannel** transfers file bytes directly between browsers over an encrypted peer connection.
- **SHA-256** verifies received files before download.
- No QR code, account, database, or cloud file storage.

The signaling service only exchanges connection setup messages. It never receives file contents. Rooms expire after five minutes and pairing codes can be used once. The server restarts clear all temporary rooms.

## Deploy the signaling service (required)

1. Push this repository to GitHub.
2. Open [Render](https://render.com/) and sign in with GitHub.
3. Choose **New → Blueprint** and select this repository. Render reads the root `render.yaml`.
4. Deploy the `airdrop-signaling` service.
5. When it is live, open its URL and check that adding `/health` returns JSON with `"ok":true`.
6. Copy the service URL and change `https://` to `wss://`.

Example: `https://airdrop-signaling.onrender.com` becomes `wss://airdrop-signaling.onrender.com`.

## Connect the website to the signaling service

1. Open `config.js` in this repository.
2. Replace `wss://YOUR-RENDER-SERVICE.onrender.com` with the real WebSocket URL from Render.
3. Commit and push the change.

## Deploy the website to Vercel

1. Open [Vercel New Project](https://vercel.com/new).
2. Import `Shanib-Muhammed/airdeop-website`.
3. Choose Framework Preset **Other**.
4. Leave Build Command empty and set Output Directory to `.`.
5. Deploy.

## Pair and transfer

1. Open the Vercel website on both devices.
2. On device A, press **Create 6-digit code**.
3. On device B, enter the code and press **Connect**.
4. Wait until both devices show **Connected**.
5. Select files and send. The receiving device gets a download link after SHA-256 verification.

## Privacy and limitations

- File bytes are sent with WebRTC, not uploaded to Render or Vercel.
- The signaling service stores pairing state in RAM only; there is no database.
- WebRTC encrypts the data channel. This version uses public STUN servers; some restrictive networks may require a TURN relay, which can relay encrypted traffic.
- Both pages must remain open during pairing and transfer. Background receiving varies by browser and platform.
- Render free services may sleep when idle, so the first connection after inactivity can take longer.
