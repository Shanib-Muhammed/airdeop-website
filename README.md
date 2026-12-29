# AirDrop Web

A static browser-to-browser file sharing app for iOS, Android and Windows browsers.

## Architecture

- **Vercel** (or any static HTTPS host) serves the website only.
- **WebRTC DataChannel** transfers file bytes directly between the two browsers.
- **QR code / copy-paste** manually exchanges WebRTC offer and answer descriptions. No signaling server, database, login, or file-storage backend is used.
- **STUN** helps browsers discover a direct network path.
- **SHA-256** verifies each received file before offering its download.

## Deploy

Import this repository into Vercel and deploy it as a static site. No environment variables, database, server process, or build command are required. The root `index.html` is the site.

Use HTTPS. Camera access for QR scanning requires a secure context (HTTPS or localhost).

## Pair two devices

1. Open the deployed website on both devices and keep both pages in the foreground.
2. On device A, click **Create connection QR**.
3. On device B, click **Scan offer QR** and scan the QR displayed by device A.
4. Device B generates an **answer QR**. Show it to device A.
5. On device A, click **Scan answer QR** and scan device B's answer.
6. Wait until both pages show **Connected**, then select files and send.

If camera scanning is unavailable, use the copy/paste text boxes: copy the offer from device A into device B's offer text box and press **Create answer from offer**. Then copy the answer from device B into device A's answer text box and press **Connect using answer**. The QR flow is the intended path.

## Privacy and limits

- File contents do not pass through Vercel or any application backend. They travel through an encrypted WebRTC data channel.
- The QR code contains connection metadata (SDP and ICE candidates), not the files.
- This version uses public STUN servers only. Some networks block direct peer-to-peer connectivity; those networks may need a TURN relay. Adding TURN means a relay service may carry encrypted traffic, so this version does not promise connectivity on every network.
- QR scanning uses third-party browser libraries loaded from jsDelivr. The page itself is static.
- Keep both browsers open during transfer. Mobile browsers may pause or terminate background tabs.
- Browser memory and device limits affect very large transfers.
- WebRTC transfers the original file bytes without image/video compression or conversion. SHA-256 is checked before the receiver offers a download.
- Pair only with someone you trust. The QR exchange is the authentication step; do not share it publicly.

## Troubleshooting

- **Camera does not open:** allow camera permission and ensure the website is served over HTTPS. Alternatively use the copy/paste exchange.
- **QR is too dense / does not scan:** use the copy/paste fallback.
- **Connection stays pending:** try both devices on another network. Some NAT/firewall combinations require a TURN relay, which is intentionally not included in this no-backend setup.
- **No connection after scanning:** make sure device A scans the answer QR from device B, not the offer QR again.
