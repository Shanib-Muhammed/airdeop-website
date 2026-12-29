# AirDrop Web

A browser-based AirDrop-style file transfer app for iPhone, Android and Windows.

## How it works

- **Vercel** hosts the static website.
- **Six-digit pairing code:** one device creates a short-lived code; the other enters it.
- **Supabase Auth + Realtime:** anonymous sign-in and private temporary signaling only. Realtime exchanges WebRTC connection descriptions, not file contents.
- **WebRTC DataChannel:** transfers original file bytes directly between browsers over an encrypted peer connection.
- **SHA-256:** verifies every received file before offering its download.
- **STUN:** helps establish a direct network path. Some restrictive networks may need a TURN relay.

No email, password, QR code, or cloud file storage is required. Both browser tabs must remain open during pairing and transfer.

## One-time Supabase setup

Project: `mwzxalwbbodocncbgswv`

1. Open [Supabase Authentication settings](https://supabase.com/dashboard/project/mwzxalwbbodocncbgswv/auth/providers) and enable **Allow anonymous sign-ins**.
2. Open [Supabase SQL Editor](https://supabase.com/dashboard/project/mwzxalwbbodocncbgswv/sql/new).
3. Run the complete SQL in `supabase/setup.sql`.
4. Open [Supabase Realtime settings](https://supabase.com/dashboard/project/mwzxalwbbodocncbgswv/settings/realtime) and turn **Allow public access** OFF. This app uses private channels and the SQL above adds membership-based authorization.
5. Keep the publishable key in the browser. Never put a Supabase secret/service-role key in this repository or frontend.

The pairing code expires after five minutes and can be used once. Failed code lookups are rate-limited per temporary anonymous user. Private Realtime policies allow only the two users assigned to a room to exchange signaling messages.

## Deploy to Vercel

Import this repository into Vercel as a static site:

- Framework preset: **Other**
- Build command: leave empty
- Output directory: `.`
- No Node server or separate hosting service is required.

The root `index.html` is the website. After the SQL and Auth settings are configured, deploy the latest commit and open the Vercel URL on both devices.

## Pair and transfer

1. Open the website on both devices.
2. On device A, press **Create 6-digit code**.
3. On device B, enter that code and press **Connect**.
4. Wait until both show **Connected**.
5. Choose files and send. The receiving device gets a download link after SHA-256 verification.

## Privacy and limitations

- File bytes are sent through WebRTC, not uploaded to Supabase or Vercel.
- Supabase stores only a temporary pairing record (code hash, room ID and the two anonymous user IDs) so the six-digit code can find the right peer.
- WebRTC encrypts the data channel. If a direct path cannot be established, a TURN relay would be needed; relay traffic is encrypted but may pass through that relay.
- Keep the page in the foreground. Browser support for background receiving and native nearby-device discovery varies by platform.
- Anonymous sign-in requires internet access. The app currently uses public STUN servers and does not include a TURN credential/service.
