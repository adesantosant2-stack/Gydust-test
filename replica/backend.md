# Backend: Gydust (local-first, no server)

Reads `replica/architecture.md`. There is no server, no database service, no
auth and no payments: personal app for one person. The "backend" is the local
store in `src/lib/store.ts` plus one public read-only API (AniList GraphQL).

## Auth

None. Single local user. No sign-up, no sessions, no passwords. The display
name is a local greeting string only. Account deletion is not applicable; the
user can clear all local data (Settings -> Hapus semua data, with confirm).

## Database

- Logical schema: `replica/schema.sql` (SQLite dialect, 5 tables: favorites,
  progress, sources, offline, settings).
- Stored as JSON collections in `localStorage` under `gydust.v1.*`; one
  writer module (`store.ts`), same function signatures the screens call.
- Access rules: every read and write is the local user's own data; nothing is
  sent anywhere except the AniList query (public catalogue, no identifiers).
  "Second user gets nothing back": there is no second user and no shared data.
- Seed: no seed script in the app; tests seed deterministic data via
  `e2e/mock.ts`. Realistic data comes from the AniList catalogue.
- Backups: Export / Import JSON in Settings (validated: app tag, array shape,
  per-row field checks; bad or foreign files show an error).

## Payments

None. No Stripe, no IAP, no ads.

## Email and jobs

None. No email, no scheduled jobs. "New episode" state is computed at read
time from AniList `nextAiringEpisode` (see `src/lib/updates.ts`).

## Integrations

- AniList GraphQL `https://graphql.anilist.co`: public, no key, no OAuth
  scopes, no sign-up. Rate limit about 90 requests per minute per IP.
  Mitigations: 10-minute response cache, 350 ms search debounce, one batched
  query for all followed anime, retry state on 429/5xx.
- Video sources: the user's own links (HLS via hls.js, MP4/WebM native) or a
  local file from the device (session only). The app never proxies or stores
  anime video content.

## Security checklist

- [x] secrets only in env vars, `.env*` in `.gitignore`, nothing in client bundles
      (no secrets exist; `.env.example` says so; no keys in the repo)
- [x] input validated: source URL must be `http(s)://` with no spaces; backup
      import validated field by field; search and name inputs trimmed and capped
- [x] authorisation checked on every read and write: single local user; the
      store only returns the local user's rows; no server routes exist
- [x] rate limits on auth, sign up, email: not applicable; API client has a
      cache and debounce as above
- [x] webhooks verify signatures: not applicable (no webhooks)
- [x] uploads: only a local file picker; the file becomes a session object URL
      and is never uploaded; no size copied into the app
- [x] no user data in URLs or logs: URLs carry only search text and tab names;
      no analytics, no logging of user data
- [x] dependencies audited (`npm audit`): see build summary
- [x] privacy policy lists every processor: no policy page needed for a
      personal app; the Tentang page states the only network read is AniList

## Files

| file | purpose |
| --- | --- |
| `src/lib/store.ts` | local data layer (favorites, progress, sources, offline, settings, export/import/clear) |
| `src/lib/anilist.ts` | AniList queries, mapping, 10-min cache, errors |
| `src/lib/updates.ts` | new-episode computation for followed anime |
| `.env.example` | states that no environment variables are needed |

## Google Drive sync (optional backup)

- Google Cloud project: `personal-mode-app` (Google Auth Platform, Personal mode).
- Android OAuth client: name `Gydust`, package `app.gydust.personal`,
  SHA-1 `C505EBC03ACEEE80779764851A77362234747E73` (debug keystore from the
  build in this workspace), client ID
  `34998408468-rfg7e5trv7g39sr72fit5gf3t74mc28h.apps.googleusercontent.com`.
  The ID is not stored in the app: Google matches the app by package name and
  signing certificate. Rebuilding on another computer gives a new debug SHA-1;
  add another Android OAuth client for it.
- Required in the project: Google Drive API enabled. Scope:
  `https://www.googleapis.com/auth/drive.file` (plus `openid` and `email` to
  show the connected account).
- Native bridge: `android/app/src/main/java/app/gydust/personal/GoogleDriveAuthPlugin.java`
  uses `AuthorizationClient` (`play-services-auth` 22.0.0) to get a 1-hour
  access token. Later calls get a new token with no UI while the grant is
  valid. Background sync never opens the consent screen (`prompt: false`).
- Files: folder `Gydust` in My Drive, file `gydust.json`. The file is the same
  JSON as Settings -> Ekspor cadangan plus `updatedAt`.
- Sync rule: compare local `gydust.v1.updatedAt` with the snapshot `updatedAt`.
  The newer side wins (push or pull); equal means nothing to do. Auto sync runs
  at app start and 4 s after a local change. The connection record lives in
  `gydust.drive.v1.conn`; access tokens stay in memory only.
- Web build: no Drive; Settings shows that Drive is Android only.

| file | purpose |
| --- | --- |
| `src/lib/driveAuth.ts` | token cache and the call to the native Google auth plugin |
| `src/lib/drive.ts` | Drive REST calls, sync compare, connect / disconnect, auto sync |
