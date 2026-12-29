# AirDrop Web

A cross-platform, AirDrop-inspired file-sharing experience for iOS, Android and Windows.

## Current status

This repository currently contains the responsive UI prototype. It supports file selection and drag-and-drop previews, but **does not yet discover nearby devices or transfer files**. Those features require a signaling/discovery service and browser/native platform integration.

## Product goals

- Preserve original bytes: no image compression, video transcoding or file conversion.
- Verify every received file with SHA-256.
- Support chunked transfers, progress, retries and resume.
- Require receiver approval before transfer.
- Pair using a short-lived one-time code as a fallback.
- Prefer direct peer-to-peer WebRTC DataChannels; use TURN relay only when direct connectivity fails.
- Use LAN discovery through a companion app/native helper where browser restrictions prevent discovery.

## Platform constraints

A website cannot reliably perform AirDrop-equivalent background nearby discovery on every iOS, Android and Windows browser. iOS Safari also restricts local-network and background behavior. A production release should combine the PWA/web UI with platform-specific discovery helpers (for example, Android NSD and Windows mDNS/Bonjour-compatible discovery; iOS local-network discovery in a companion app), plus a small signaling service. The same browser UI can then handle pairing and transfer where supported.

## Run locally

Open `index.html` in a modern browser, or serve the repository with any static web server.

## Planned architecture

1. Web UI / PWA: device list, pairing, file picker, receive approval and transfer progress.
2. Signaling: authenticated WebSocket service exchanging WebRTC offer/answer/ICE messages and short-lived pairing codes. Signaling carries no file contents.
3. Discovery: local-network mDNS/Bonjour or native platform discovery helpers; browser-only fallback is manual code / QR.
4. Transfer: WebRTC DataChannel, bounded chunks, backpressure, per-chunk acknowledgement, retry/resume and SHA-256 verification.
5. Relay fallback: TURN for networks where direct peer-to-peer is blocked. Relay traffic should be encrypted end-to-end by WebRTC DTLS.

## Important

“Lossless” means transferring the original file bytes unchanged. A successful implementation must verify the received file hash against the sender's hash before marking a transfer complete.
