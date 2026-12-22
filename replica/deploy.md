# Deploy: Gydust (personal Android install)

Date: 2026-12-22. Commit: not committed (working tree). Go from user: **not yet**
- I did not install the app on the user's phone; that is the user's step.

Target: one personal Android phone. No server, no domain, no accounts, no keys,
no Stripe, no store listing. The "go live" here is: install the APK on the
phone and try the core loop.

## Preflight (all must pass)

| check | command | result |
| --- | --- | --- |
| unit/e2e suite green | `npx playwright test` | PASS: 25 passed (15 flow tests + 10 axe scans), 0 failed |
| no open S1 or S2 bugs | `replica/bugs.md` | PASS: 4 bugs found, all fixed (1 S2 schedule time, 1 S2 real-API 400, 1 S3 a11y, 1 S4 form state) |
| parity: all must-haves done | `parity.py replica/features.csv` | PASS: must-haves 11 of 11, features 97.7 |
| rebrand sweep clean | `sweep.py . --config replica/brand.json` | PASS: clean (no original name/domain/colour in app code) |
| store listing passes | `listing.py replica/launch/listing.json` | PASS: 0 errors, 0 warnings (not shipping to a store) |
| production build passes | `npm run build` | PASS |
| tokens contrast | `contrast.py replica/design/tokens.json` | PASS: 16 pairs, 0 AA failures |
| dependencies audited | `npm audit --omit=dev` | PASS: 0 vulnerabilities after react-router-dom upgrade to 7.18.8 |
| privacy/terms pages | not needed: personal app, no collection, no account; Tentang page explains the single public read (AniList) | n/a |
| account deletion | no account; Settings -> Hapus semua data clears local data with a confirm sheet | PASS (e2e F07) |
| favicon, titles, icons are ours | `public/icon.svg`, PNG icons, Android launcher mipmaps replaced, app name Gydust | PASS |

No failure blocks the install.

## Build output

- Web build: `dist/` (Vite, base `./`, hash router).
- Android shell: Capacitor 7, app id `app.gydust.personal`, minSdk 24
  (Android 7.0; needed by Google Play services auth 22.0.0), target/compile
  SDK 35, debug signed.
- APK: `releases/Gydust-1.0.0-debug.apk` (copy of
  `android/app/build/outputs/apk/debug/app-debug.apk`).
- Build tools used in this sandbox (not part of the repo): Temurin JDK 21 and
  Android command-line tools + platform 35 + build-tools 35 in `/tmp/android`;
  Gradle wrapper downloads Gradle 8.11.1.

## Production services

None. No database project, no env vars, no Stripe live mode, no OAuth client,
no email domain. `.env.example` states that no keys are needed.

## Host and domain

None. The app runs locally from the APK; the service worker caches the shell
for offline use in a browser build.

## Install steps for the user (the stop point)

1. Copy `releases/Gydust-1.0.0-debug.apk` to the phone (USB, cloud drive or
   `adb install`).
2. Allow "install unknown apps" for the file manager when asked.
3. Open Gydust, search a title, open an episode, add your own `.m3u8`/`.mp4`
   link (or pick a local file), and press play.
4. Check Android back button, rotation and real playback on the phone. Those
   could not be checked in the headless sandbox.

## Watch it

No analytics or error tracking (personal, no data leaves the phone except the
AniList catalogue read). If something breaks on the phone, connect it to a
desktop and inspect the WebView with `chrome://inspect`, then add a row to
`replica/bugs.md`.

## Mobile

Android only. The APK is a debug build: fine for personal sideloading, not for
Play. To publish later: user creates a Play developer account ($25), builds a
release APK/AAB with their own keystore (`./gradlew bundleRelease` plus signing
config), fills the Data safety form (no data collected, no sharing; network
read only to AniList), and uploads with the listing from replica-launch.
