## Parity: 83.1 / 100

features 97.7  (17 counted, must-haves 11 of 11 done)
layout   24.5  (3 screens compared)

## By area, weakest first
- offline                       50.0  (1 features)
- catalog                      100.0  (2 features)
- search                       100.0  (2 features)
- detail                       100.0  (2 features)
- player                       100.0  (2 features)
- localisation                 100.0  (1 features)
- history                      100.0  (3 features)
- watchlist                    100.0  (1 features)
- schedule                     100.0  (1 features)
- updates                      100.0  (2 features)

## Missing, in build order
- [should] offline: Save episode source for later (offline shelf), partial  (keeps title and link only; the video is not cached in the app)

## Left out on purpose (not scored)
- Sign up with email or Google: personal local app has no account or server
- Cloud sync across devices: no server in a personal local app
- Premium subscription and in-app purchases: no payments in a personal app
- Ads and ad-unlock keys: no ads in a personal app
- Wibugem minigame coins and dungeon: gamified coin sink not part of watching
- Global chat clans and wallpapers: social network needs their users
- Anime catalogue video files and Indonesian subtitles: licensed content owned by the original; the user adds own sources

## Yours, not in the original (not scored)
- Export and import personal data
- Watch without ads or an account
- Clear player error with retry instead of endless buffering
- Backup restores progress after reinstall
- Data stays on the device

## Screens
- replica/clone-screens/S01.png             23.9
- replica/clone-screens/S03.png             23.9
- replica/clone-screens/S02.png             25.6

## Notes on the layout score

The three original screenshots are low-resolution Google Play listing images
(288x512) in an unknown state (different data, banner art, promo overlays).
They were compared only to check hierarchy, as replica-diff asks. A score of
about 24 ("different") here means the clone is not a pixel copy of the store
art - it is not a regression; the feature score is the parity number that
matters. The clone keeps the same information hierarchy (top search entry,
row sections of poster cards, poster + episode grid on detail, player on top
of the watch screen) with its own brand, colours and copy.

Behaviour differences (walked in the clone only; the original was not driven
because no account/browser session was connected):
- Follow an anime: 1 tap in the clone (Ikuti). Updates: bell -> Pembaruan.
- Watch with own source: 3 taps (episode -> Tambah sumber -> Simpan).
- Continue watching: 1 tap from Beranda.
- Unfollow / unwatch / delete history: 1 tap each, no confirmation needed
  except "Hapus semua data".
- No ads, no keys, no login, no minigame, no chat: those flows do not exist
  in the clone (skip rows in features.csv).
