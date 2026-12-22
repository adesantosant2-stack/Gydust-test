# Bugs: Gydust

Only reproduced bugs are listed. "To check" items are separate at the end.

## Fixed

### BUG-001 Airing times shown as 1970 (schedule empty/wrong, updates wrong time)
- Severity: S2 (features broken: jadwal and tanggal pembaruan wrong)
- Steps: open Jadwal with mocked schedule -> "Tidak ada rilis di hari ini"; the
  item was there. Pembaruan formatted dates likewise.
- Expected: items grouped under today's local weekday, time shown as HH:mm.
- Actual: `airingAt` from AniList is in seconds; the UI passed it to
  `new Date(ms)` helpers. Everything landed in January 1970.
- Evidence: failing test F06 "hari ini dan besok" + snapshot in
  `test-results` before the fix.
- Fix: multiply by 1000 at the two format sites (`src/screens/Schedule.tsx`,
  `src/screens/Updates.tsx`). Test F06 now passes.

### BUG-002 Real catalogue answered 400 on home, search, detail, updates
- Severity: S2 (core catalog broken against the real API)
- Steps: real API run (`node scripts/shots.mjs`, no mocks) -> S01/S03/S08
  showed "Katalog membalas dengan kode 400".
- Cause: the shared GraphQL field list requested `Media.color`; the field is
  `coverImage.color`. Schedules query worked because it did not use the list.
- Evidence: 400 responses and error screens in the first screenshot pass.
- Fix: removed `color` from the media field list in `src/lib/anilist.ts`.
  Live re-run of the screenshot pass finished with zero console errors and
  real rows/covers on S01, S03, S04, S07, S08.

### BUG-003 Accessible names did not contain the visible text
- Severity: S3 (screen reader users hear a mismatch; serious axe finding)
- Screens: Beranda, Cari, Detail, Saya, Sistem desain.
- Cause: `aria-label` on poster cards, episode links, history rows, update
  rows and the home search shortcut replaced the visible text.
- Fix: removed those aria-labels; episode links use sr-only "Tonton episode N"
  with visible parts aria-hidden; score badges stay aria-hidden.
- Evidence: all 10 axe scans now pass with zero violations.

### BUG-004 Source form kept the previous URL and label after closing
- Severity: S4 (cosmetic, but easy to save a wrong source)
- Steps: add a source, reopen the Sheet -> old URL/label still filled.
- Fix: SourceForm is keyed by episode + sheet open state, so it mounts clean.
  Test F02 asserts the field is empty on reopen.

## To check (not reproduced, no fix claimed)
- Native Japanese title on Detail renders as boxes on the headless test
  machine (no CJK font installed there). Android ships Noto CJK; verify on a
  real phone.
- HLS (.m3u8) playback and local file playback were not exercised with a real
  stream; only mocked empty MP4 responses. Verify on a real phone.
- Backup download inside the Android WebView (blob anchor) is untested on a
  device. Verify export/import on the phone.
- Android hardware back button closes the app on the first press at any
  screen (Capacitor default). Verify the wanted behaviour on the phone.
