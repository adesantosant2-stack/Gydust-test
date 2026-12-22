# Test plan: Gydust

Clone only. The original's servers were never called by any test; the e2e
suite mocks AniList in `e2e/mock.ts`. The real API was read only by the
manual screenshot pass and the live smoke check.

Device profile for automated runs: Playwright `Pixel 7` (Chromium, 412x915
viewport, mobile + touch). Spec: `e2e/flows.spec.ts`.

## F01 Cari dan buka anime (home -> search -> detail -> player)
- Happy F01-H1: type "one", open result, open episode 1 -> player placeholder.
- F01-E1 empty search shows popular list; F01-E2 no results -> empty state +
  reset button; F01-E3 genre chip filters; F01-E4 long title wraps in card
  (fixture title > 60 chars); F01-E5 API 500 on home -> error + retry recovers;
  F01-E6 API 502 on detail -> error + retry recovers; F01-E7 slow network
  (loading skeletons shown while pending).
- Covered: H1, E1, E2, E3, E5, E6 automated. E4, E7 manual/by eye.
- Not covered: refresh mid-flow (hash router keeps state; manual on phone).

## F02 Sumber video milik sendiri
- F02-H1 paste a valid URL and save -> source listed, video element created.
- F02-E1 empty submit -> "Tautan video wajib diisi."; F02-E2 invalid URL ->
  http/https message; F02-E3 second source -> picker switches; F02-E4 delete
  active source -> next source or empty state; F02-E5 form resets on reopen;
  F02-E6 catalog 502 -> player still usable, heading falls back to "Anime #21".
- F02-N1 https-only rule (http is accepted; warning text in hint).
- Covered: H1, E1-E6 automated (video network mocked empty; real stream is
  manual on phone).
- Manual: HLS .m3u8 playback, MP4 playback, local file picker, video error
  message on a dead link.

## F03 Lanjut menonton
- F03-H1 seeded progress shows "Lanjutkan menonton" card, opens episode 2,
  shows "Episode 2 dari 12"; history row shows position and progress bar.
- F03-E1 first run -> onboarding empty state with CTA.
- Covered: H1, E1 automated. Save-on-pause and resume seek need a real video:
  manual on phone.

## F04 Ikuti anime dan pembaruan
- F04-H1 follow -> pressed state, bell badge "1 baru", watchlist tab shows
  poster, Pembaruan shows "Episode 12 sudah tayang", unfollow -> empty state.
- F04-E1 (manual) double tap: toggle is idempotent per click, two clicks
  follow then unfollow; covered by F04-H2 remove button path.
- Covered: H1 + remove automated.

## F05 Tandai episode selesai
- F05-H1 mark watched -> stored finished row, watch screen shows "Batalkan
  selesai"; undo -> row removed, history empty.
- F05-E1 delete a history row -> empty state, home falls back to onboarding.
- Covered: both automated.

## F06 Jadwal rilis
- F06-H1 today chip -> today's item with local time; "Besok" -> tomorrow's
  item; tap item -> detail.
- F06-E1 empty day -> empty state (seen in real data screenshot run).
- Time zone: items grouped by device local weekday; logic covered implicitly
  (mock sets local midnight). Covered: H1 automated.

## F07 Kelola data pribadi
- F07-H1 save name -> toast, greeting uses it after navigation; autoplay
  switch toggles; export downloads `gydust-cadangan-YYYY-MM-DD.json` with
  app tag and rows; clear all asks for confirm then empties data.
- F07-E1 import invalid JSON -> "File bukan JSON yang valid."; F07-E2 foreign
  app file -> "File ini bukan cadangan Gydust."; F07-E3 incomplete backup ->
  "Cadangan tidak lengkap..."; F07-E4 import good backup restores watchlist.
- Covered: all automated.

## Accessibility (axe-core, WCAG 2 tags)
Ten screens scanned: Beranda, Cari, Detail, Tonton, Saya, Jadwal, Pembaruan,
Pengaturan, Tentang, Sistem desain. Zero violations required. Manual: screen
reader labels and keyboard-only pass not run on a device.

## Edges that stay manual (on the phone)
- Real video playback (HLS/MP4), resume after killing the app, rotation,
  Android back button, file picker, backup download inside the WebView.
- Slow network/throttled playback (no in-app bitrate control).
