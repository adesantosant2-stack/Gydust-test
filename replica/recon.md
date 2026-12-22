# Recon map: Wibuku (Android)

Scope: the core watching loop of the Wibuku anime streaming app (browse, search,
anime detail, episode player, history, watchlist, schedule/updates). Built as a
personal-use Android app. Not cloned: the anime catalogue itself, ads, premium
billing, account, minigame and social features.
For: the user's own personal use on Android.
Date: 2026-12-22

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Google Play listing | https://play.google.com/store/apps/details?id=wibuku.app.wibuku | description, feature list, data safety, 24 screenshots, reviews |
| 2 | marketing site | https://wibuku.app/ | positioning, premium features, testimonials |
| 3 | premium portal | https://premium.wibuku.app/ | plans: 1/3/6/12 months, Rp 12.000 to Rp 99.000, Wibugem coins |
| 4 | privacy policy | https://wibuku.app/privacy.html | collects name, email, photo, device id |
| 5 | app data tracker | https://appdashboard.app/app/wibuku.app.wibuku | version 1.4.9, Android 7.1+, permissions, rating history |
| 6 | user reviews | https://play.google.com/store/apps/details?id=wibuku.app.wibuku | verbatim quotes in `reviews.csv` |
| 7 | user's own account | not used | no browser session was connected |

Reading only. No code, bundles, binaries or private endpoints of the app were
looked at.

## Core loop

Open the app, find an anime, pick an episode and watch it. Then come back:
the app remembers where you stopped and tells you when a new episode is out.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Home (Beranda) | launch, bottom nav 1 | show what to watch now | search field, section rows, poster cards, bottom nav | loading, filled, empty (new user), error |
| S02 | Search | search field, bottom nav 2 | find an anime by title or genre | search input, genre chips, result grid | empty query, results, no results, loading, error |
| S03 | Anime detail | tap a poster | decide and pick an episode | cover, title, score, synopsis, genres, episode list, follow button | loading, filled, long synopsis, error |
| S04 | Player | tap an episode | watch the video | video surface, episode switcher, source picker, progress save | playing, loading, no source, error |
| S05 | History | bottom nav 3 (tab) | resume what you watched | continue list with progress bars | empty, filled |
| S06 | Watchlist | bottom nav 3 (tab) | followed anime for updates | poster grid, remove | empty, filled |
| S07 | Schedule | bottom nav 4 | what airs today and this week | weekday tabs, airing list | loading, filled, error |
| S08 | Updates | bell in header | new episodes of followed anime | update list | empty, filled |
| S09 | Settings | gear in header | name, data export/import, clear | form, buttons | saved, confirm |
| S10 | Premium | profile area | pay for no ads / HD | plan cards (Rp 12.000 to Rp 99.000) | not cloned |
| S11 | Profile / account | bottom nav 5 | sign in, sync | email / Google sign in | not cloned |
| S12 | Wibugem minigame / chat / clan | inside the app | gamified coin sink and social | game UI | not cloned |

Note: the original has no public web version. Layout was inferred from the
listing description, the 24 Play Store screenshots (as a set of phone screens)
and the user reviews. Colour values are not measured from those screenshots.

## Flows

```
F01 Find and start an episode
    S01 -> S02 (type "one piece") -> S03 (tap result) -> S04 (tap episode)
    happy path taps: 4
    edge: no results, slow network, error from API, long title

F02 Watch with your own source
    S04 -> source sheet (paste URL or pick file) -> play
    happy path taps: 3
    edge: invalid URL, m3u8, unsupported type, file too big, offline, source removed

F03 Continue watching
    S01 (continue row) -> S04
    happy path taps: 2
    edge: first run (no row), finished episode, progress past end

F04 Follow an anime and catch new episodes
    S03 (follow) -> S08 (Updates) -> S03 -> S04
    happy path taps: 4
    edge: empty watchlist, no upcoming episode, unaired show

F05 Mark watched / unwatch an episode
    S03 (episode list) -> toggle watched
    happy path taps: 1
    edge: double tap, finished show, specials (episode 0)

F06 Check the airing schedule
    S07 (day tab) -> S03
    happy path taps: 2
    edge: empty day, time zone (shown in device local time), error

F07 Manage personal data
    S09 -> export JSON / import JSON / clear all
    happy path taps: 2
    edge: bad JSON, huge import, clear then back button
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| BottomNav | 4 tabs, active, icon, label | default, active, focus | S01, S02, S05, S07 |
| TopBar | title, bell with badge, gear | default, scrolled | S01..S09 |
| SearchField | with icon, clear button | empty, typing, disabled | S01, S02 |
| Chip | genre filter, weekday tab | default, selected, focus | S02, S07 |
| PosterCard | grid tile, row tile, with score badge | default, hover, focus, loading, fallback art | S01, S02, S05, S06, S08 |
| SectionRow | horizontal scroller with header | loading, empty, error, filled | S01 |
| Skeleton | text, poster, detail | animated, reduced motion | all loading |
| EmptyState | icon, title, body, optional action | — | S01-S08 |
| ErrorState | message, retry button | — | all data screens |
| ProgressBar | thin, episode | 0-100 | S01, S05, S03 |
| Button | primary, secondary, ghost, danger | default, hover, active, focus, disabled, loading | all |
| EpisodeTile | number, title, watched flag, progress | default, watched, current, focus | S03, S04 |
| Sheet / Dialog | source sheet, confirm clear | open, closing, focus trap | S04, S09 |
| SourceForm | URL input, file picker, save | idle, invalid, saved | S04 |
| Toast | info, success, error | visible, hidden | all |

## Inferred data model

```
Anime       id (AniList id), romaji, english, native, cover, banner, color,
            synopsis, genres[], episodes, duration, status, seasonYear, score,
            format, studio, nextAiringEpisode { ep, at }
            evidence: S03 detail, S01 rows, S07 schedule. confidence: high (public catalogue API)

Favorite    animeId, title, cover, addedAt, watchedEpisodes[]
            evidence: S06 watchlist, "subscribe" in listing. confidence: high

Progress    animeId, episode, positionSec, durationSec, finished, updatedAt
            evidence: "riwayat tontonan", continue watching, reviews. confidence: high

Source      animeId, episode, kind (url | file), url, label, addedAt
            evidence: S04 source picker. confidence: medium (reviews mention resolution and server switch)

AiringItem  animeId, episode, airingAt
            evidence: S07 schedule, "notifikasi ketika anime update". confidence: high

Setting     displayName, autoplayNext, dataVersion
            evidence: S09. confidence: guess (the original keeps these server-side)
```

Relationships: Anime 1-n Source, Anime 1-n Progress, Anime 1-1 Favorite (local
user). One local user only: no accounts in the clone.

## Feature matrix

See `features.csv`. Must: 11, should: 6, could: 2, skip: 8.

## Out of scope (cannot or should not be cloned)

- The anime catalogue, the video files and the Indonesian subtitle files.
  That is licensed content and the original's own servers. The clone uses
  public metadata (AniList) and plays only sources the user adds.
- The ads and the ad-unlock "keys" system; the premium subscription and
  in-app purchases; the Wibugem minigame, coins, global chat, clans and
  wallpapers.
- Accounts, cloud sync and analytics. The clone is local-only: no sign-up,
  no data leaves the phone except catalogue reads to the public API.

## Size

Screens 9 (S01-S09), flows 7, entities 5. Hard parts: video playback of
user-supplied HLS/MP4 sources, progress persistence, airing schedule across
time zones. Size: M.
