# Fix plan and angle (from real user feedback)

Sample: 17 verbatim reviews from 3 sources (Google Play, Appbrain, Aptoide),
6 with star ratings. Read on 2026-12-22 from public pages. Small sample: it
supports a direction, not a ranking. Full tool output: `replica/feedback.md`.

## 1. What they hate

| # | problem | reviews | sources | quotes |
| --- | --- | --- | --- | --- |
| 1 | Paying for premium breaks or does not fix watching | 3 | 2 | "After I purchase the premium 1 month I can't watch anime again because the app always order to restart the app" (appbrain, 2*); "hilang subscription nya juga pula udah bayar premium" (google-play); "activation and termination issues were mentioned" (google-play) |
| 2 | Player errors: endless buffering, an error screen after idle, subtitle typos | 3 | 1 | "Pemutar video terkunci pada status loading (ikon berputar) tanpa memunculkan pesan kesalahan" (google-play); "kadang subtitle nya kadang ngawur" (google-play); "di diemin bentar terus balik lagi suka kaya error" (google-play) |
| 3 | Updates and logouts lose progress | 2 | 1 | "saya logout ... malah hilang semua progress nya" (google-play); "cuma 1-2 mb doang juga nyebelin, lagi nonton tiba-tiba keluar" (google-play) |
| 4 | Minigame and coin spending push | 1 | 1 | "they got this minigame feature inside the app, but extremely push user to put huge amount of money into it" (google-play, 1*) |
| 5 | Login blocked by "securing token" loading | 1 | 1 | "susah kbuat masuk apk nya.. \"Sedang mengamankan token\". loading lama ujung² nya ga bisa masuk" (google-play, 1*) |

Themes 3 and 5 are thin (fewer than 3 reviews, one source). List them, do not
call them a trend.

## 2. What is missing (asked for by name)

- More titles in the catalogue: "Could you please add One Piece Fan Letter (2024) to Wibuku, preferably with Indonesian subtitles?" (1 review, google-play).
- Offline download: the site's own testimonial wall carries a request for it ("Semoga nanti ditambahin fitur download offline ya dev!"), but it is not in the review sheet, so treat it as one weak signal.
- Nothing else matched the request patterns. Thin.

## 3. What is unsolved

- Watching without an account, without ads and without a paywall. The app is
  free but gates episodes behind ads/keys, pushes premium, and needs a
  server-side account that can lose your data.
- A personal, local-first app for one person: no social feed, no clans, no
  minigame, no login. The original serves a mass audience and adds those to
  monetise; a personal clone does not need them.

## 4. Fix plan (top 5, by evidence x cost)

| # | fix | size | where | evidence |
| --- | --- | --- | --- | --- |
| 1 | No ads, no keys, no premium, no account | S | this clone (onboarding, all screens) | themes 1, 4, 5 |
| 2 | Local-first data: progress, list and sources stay on the phone; JSON export/import restores everything | S | `src/lib/store.ts`, S09 | theme 3 |
| 3 | Clear player errors with a retry button, several sources per episode, and a source switcher | S | S04 `Watch.tsx` | theme 2 |
| 4 | Updates list plus a bell count instead of push spam | S | S08, `useUpdates` | theme 3, 4 |
| 5 | Offline shelf for episodes (link + metadata) with a clear note that video is not mirrored | S | S04, `store.ts` | missing #2 |

All five are in the app; row 5 is `partial` in `features.csv` because the video
file itself is not cached. New rows are added to `features.csv` with
`original=no`.

## 5. The angle

1. For anime watchers in Indonesia who are tired of ads, episode keys and
   premium that breaks, **Gydust** keeps your list, your position and your own
   video sources on your phone, with no account and no paywall.
   Evidence: price/paywall theme (3 reviews, 2 sources) and player-bug theme
   (3 reviews, 1 source).
2. For people whose watch history vanished after a logout or an update,
   **Gydust** stores everything locally and gives you a one-file backup.
   Evidence: theme 3 (2 reviews, 1 source) - thin.
3. For viewers who add their own sources, **Gydust** is a quiet player: clean
   catalogue, clear errors, multiple sources per episode, no gamified noise.
   Evidence: themes 2 and 4 (4 reviews, 1 source).

Recommended: **1**. It covers the strongest themes, it is honest for a
personal app, and it gives a clear name and voice for replica-brand.
