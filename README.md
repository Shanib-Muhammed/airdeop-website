# AirDrop Web

A real browser-to-browser file transfer application for Android, iOS and Windows browsers.

## What works

- A Node.js + Socket.IO signaling server creates temporary six-digit rooms.
- A second browser joins with the code; the server connects the two peers.
- Files are transferred using a WebRTC DataChannel (peer-to-peer where the network permits).
- The signaling server does **not** receive file bytes.
- Files are chunked, transferred with backpressure, reconstructed under their original filename/MIME type, and checked using SHA-256 before being offered for download.
- Multiple files, drag-and-drop, progress and connection status.

## Run it

Requirements: Node.js 20 or newer.

```bash
npm install
npm start
```

Open `http://localhost:3000` in two browser windows or two devices that can reach the server. On device A choose **Create receiving / sharing room**. On device B enter the six-digit code and choose **Join**. Once connected, select files on either device and press **Send selected files**. The receiver downloads each verified file.

For two phones/computers on the same Wi-Fi, run the server on a computer and open its LAN address (for example `http://192.168.1.20:3000`) on both devices. Allow the server through the computer firewall. This is local-network operation; internet access is not needed for the signaling path when both devices can reach the local server. Browser WebRTC support and local-network permissions vary by platform.

## Deployment

Deploy as a **long-running Node.js service** on a host that supports WebSocket/Socket.IO connections (for example Render, Railway, Fly.io, or a VPS). Set the start command to `npm start`. Do not deploy this Socket.IO server as a static-only site or ordinary serverless function. Use HTTPS in production.

## Important platform and network limitations

- Browser pages cannot provide universal AirDrop-style automatic discovery. This implementation uses a six-digit pairing code and a live signaling service.
- WebRTC uses STUN to attempt direct connectivity. Some networks require a TURN relay; configure a TURN service in `rtcConfig.iceServers` in `index.html` for reliable connectivity behind restrictive NATs. TURN relays encrypted WebRTC packets but consumes relay bandwidth.
- iOS Safari must remain open during transfers; background transfer is not guaranteed. Large transfers depend on browser memory and device limits.
- A browser website cannot receive files in the background or integrate with the native AirDrop share sheet like a native app.
- The transfer preserves file bytes; SHA-256 is checked before marking a file verified. If the hash fails, the receiver does not offer the file as successful.
- The six-digit room code is temporary and intended for two devices. Share it only with the intended recipient.

## Security notes

Use HTTPS for public deployment. Pairing rooms are temporary and in-memory; restarting the service clears them. For a public production service, add rate limits, abuse protection, room expiry, authentication/consent UX, TURN credentials and operational monitoring. Do not expose the signaling server without these protections to an untrusted large audience.
