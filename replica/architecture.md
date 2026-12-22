# Architecture: Gydust (personal Android clone of Wibuku)

Reads `replica/recon.md` and `replica/features.csv`.
Date: 2026-12-22

## Step 1: the stack

This is a personal app for one person on one Android phone. There is no server,
no account and no billing. Every choice follows from that.

| layer | choice | why |
| --- | --- | --- |
| app | Vite + React 18 + TypeScript, hash router | one code base; runs in the Android WebView (Capacitor) and in any browser |
| styling | plain CSS with tokens (`replica/design/tokens.css`) | no build extra; tokens are single source |
| Android shell | Capacitor 6 (Android project in `android/`) | wraps the built web app in an APK; gives back button, status bar, file picker |
| data | local storage on the device (`localStorage` JSON store behind one module) | personal data never leaves the phone |
| catalogue | AniList public GraphQL API (`https://graphql.anilist.co`) | free, no key, no sign-up, covers, scores, episode counts, airing schedule |
| video | `<video>` + `hls.js` (HLS `.m3u8`) for sources the user adds | the clone ships no video content |
| icons | `lucide-react` (ISC licence) | open icon set, not the original's icons |
| tests | Playwright + `@axe-core/playwright` | flows end to end with the network mocked |

No microservices, no database server, no auth provider, no Stripe, no email.
The original's server-owned parts (accounts, catalogue, ads, premium) are
listed as `skip` in `features.csv` with reasons.

## Step 2: the schema

Logical schema in `replica/schema.sql` (SQLite dialect, one row per record).
In the app it is stored as five JSON collections in `localStorage`
(`gydust.v1.*`) through `src/lib/store.ts`:

```
kv:      favorites, progress, sources, offline, settings
```

`replica/schema.sql` is the reference shape. If the app is ever moved to a
SQLite plugin or a server, the same tables apply. Access rule: one local user,
all data is theirs, so every query in `store.ts` reads and writes only the
local store; nothing is sent anywhere except the public AniList query.

Hard constraints:

- one progress row per (anime_id, episode): primary key, upsert;
- one source row per (anime_id, episode, url);
- favorites keyed by anime_id;
- `position_sec <= duration_sec` check;
- times stored as UTC epoch milliseconds.

## Step 3: the API

No own server. External API: **AniList GraphQL**, public, no key, rate limit
about 90 requests per minute (the client caches every response for 10 minutes
in `localStorage` and shows a retry state on 429).

Every route calls `src/lib/anilist.ts`:

| operation | AniList query | used by | flow |
| --- | --- | --- | --- |
| home rows | `Page.media` sort `TRENDING_DESC`, `POPULARITY_DESC` season, `SCORE_DESC` | S01 | F01, F03 |
| search | `Page.media(search, genre_in, page, perPage)` | S02 | F01 |
| detail | `Media(id)` + relations + recommendations | S03, S08 | F01, F04, F05 |
| schedule | `Page.airingSchedules(airingAt_greater, airingAt_lesser)` | S07 | F06 |
| updates | `Page.media(id_in: favorite ids)` with `nextAiringEpisode` | S01, S08 | F04 |

Local data layer (`src/lib/store.ts`), same function signatures for screens:

| function | what it does | flow |
| --- | --- | --- |
| `toggleFavorite(anime)` | add or remove a watchlist row | F04 |
| `isFavorite(id)` | read one | F04 |
| `saveProgress(animeId, ep, position, duration)` | upsert progress; auto-finish at 92% | F03, F05 |
| `setWatched(animeId, ep, watched)` | mark episode watched or clear it | F05 |
| `getContinue()` | progress rows, newest first, unfinished | F03 |
| `addSource(animeId, ep, url, label)` / `sourcesFor` / `removeSource` | per-episode sources the user adds | F02 |
| `toggleOffline(animeId, ep)` | offline shelf (keeps metadata and the saved source link) | F02 |
| `getSettings()` / `saveSettings()` | display name, autoplay next | F07 |
| `exportData()` / `importData(json)` / `clearAll()` | backup and reset | F07 |

Background jobs: none. In-app "new episode" count is computed from the
AniList `nextAiringEpisode` at read time. No push notifications: the original
uses FCM; a local app shows updates in-app.

## Step 4: the parts that bite

- **Time zones.** AniList gives `airingAt` as UTC seconds. The schedule screen
  groups by the device's local weekday, and shows local time.
- **Rate limits.** AniList allows about 90 requests/minute per IP. Cache
  responses for 10 minutes, batch favorite ids in one query, debounce search.
- **Playback sources.** User URLs can be HLS (`.m3u8`, needs `hls.js` on
  Android Chrome/WebView), MP4/WebM (native), or a local file (object URL, valid
  only for the session). Invalid URL, CORS blocks, and expired links are normal
  and each gets a clear message with a retry.
- **CORS / mixed content.** The Android shell allows cleartext only if the user
  adds an `http://` source; https sources are recommended in the UI.
- **Offline.** The offline shelf stores the metadata and the link; the app
  shell is cached by the service worker. Video files are not mirrored by the
  app (size, and content is the user's).
- **Progress races.** One writer (the player) at a 5 s interval; last write
  wins; flush on pause, page leave and visibility change.
- **Long content.** Titles up to 200 characters wrap to two lines; synopses
  collapse with a "more" toggle.

## Step 5: build order

1. **Vertical slice**: S01 home → S03 detail → S04 player with a pasted MP4
   URL → progress saved → S01 continue row. `store.ts` is real from the start.
2. **Must-haves**: S02 search and genre filter; S06 watchlist; S05 history;
   mark watched; Indonesian UI copy.
3. **Should-haves**: S07 schedule; S08 updates and bell badge; offline shelf;
   autoplay next.
4. **Fixes** from replica-entrepreneur (see `replica/fixes.md`).
5. **Android**: `npm run build` → `npx cap sync android` → Gradle debug APK.

Milestones and their screens/tables:

| milestone | screens | tables |
| --- | --- | --- |
| M1 slice | S01, S03, S04 | progress, sources |
| M2 core | S02, S05, S06 | favorites, progress |
| M3 extras | S07, S08, S09 | offline, settings |
| M4 polish | all | all |
