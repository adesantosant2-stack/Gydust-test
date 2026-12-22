# Build log: Gydust

Clean room: every line written from `replica/recon.md`, `architecture.md` and
`design/`. No original code, assets, copy or domains. Tokens only in styles.

| date | screen / file | status | notes |
| --- | --- | --- | --- |
| 2026-12-22 | shell (`App.tsx`, TopBar, bottom nav, toasts) | done | hash router so the Android WebView can serve it from file:// |
| 2026-12-22 | S01 Beranda | done | continue row, onboarding empty state, 3 AniList rows, skeleton/error/retry |
| 2026-12-22 | S02 Cari | done | debounced search, genre chips, load more, no-results, error |
| 2026-12-22 | S03 Anime detail | done | banner, meta chips, follow, synopsis expand, episode grid with watched toggle + progress |
| 2026-12-22 | S04 Tonton | done | HTML5 video + hls.js for m3u8, source sheet (validate, several sources, delete, local file), progress save, resume, autoplay next, offline shelf |
| 2026-12-22 | S05/S06 Saya | done | history tab (progress, delete) and watchlist tab (remove) |
| 2026-12-22 | S07 Jadwal | done | 7-day chips, local time grouping, empty day |
| 2026-12-22 | S08 Pembaruan | done | followed anime, new-episode flag from nextAiringEpisode |
| 2026-12-22 | S09 Pengaturan | done | name, autoplay switch, export/import JSON, clear-all confirm sheet |
| 2026-12-22 | S10 Tentang + S11 Sistem desain | done | landing page and component showcase |
| 2026-12-22 | PWA files | done | manifest, service worker (prod only), SVG icon + PNG sizes |
| 2026-12-22 | Android shell | done | Capacitor 7 project in `android/`, app id `app.gydust.personal`, launcher icons replaced |
| 2026-12-22 | local data layer | done | localStorage store with same signatures as architecture; immutable backup format |
| 2026-12-22 | tests | done | 25 Playwright tests (mock AniList), see test-plan.md |

Harder than expected:
- Airing times from AniList are in seconds, the UI formatted milliseconds.
  Caught by the schedule test; fixed in Schedule and Updates.
- The first live run answered 400 from AniList: the shared GraphQL field list
  asked for `Media.color`, which does not exist (it lives on `coverImage`).
  Mocked tests could not catch it; the live screenshot run did. Fixed.
- Accessibility: custom `aria-label`s on cards and rows broke the
  "label contains visible text" rule (axe). Removed them; visible text and a
  few sr-only spans now name the controls.

Missing / partial:
- Offline shelf keeps the link and metadata only; the video file is not
  cached (marked `partial` in features.csv).
- No push notifications; updates live in the app (bell count).
- Native Japanese titles render as boxes when the system has no CJK font
  (headless test machine). Android phones ship Noto CJK; check on device.
