# Brand: Gydust

Date: 2026-12-22. Personal app, not published to stores.

## Step 1: the name

Angle from `fixes.md`: your list, your position and your own sources, on your
phone, without ads, paywall or account.

Candidates (20): TontonAja, Nontonia, Kumo, Tontonku, Anivue, Kolek,
Nobara, Tela, Layar, TontonJuga, Saksina, TontonYuk, Kirana, Aneka, Vidra,
Tontonin, Layara, TemanNonton, Pondok, Gydust.

Shortlist of 5, after the filters (not similar to the original in sound, look
or meaning; short; spellable; does not fight the angle):

| name | why it stayed |
| --- | --- |
| Gydust | chosen by the user on 2026-12-22; invented, short, easy to spell |
| Tontonku | descriptive ("my watch"), a bit generic |
| Layara | from "layar" (screen); soft, but close to "layar" products |
| Anivue | says "anime view", but mixes English |
| Nobara | a character name (Jujutsu Kaisen), so not free to use |

Chosen: **Gydust** (user rename, 2026-12-22). The checks below were run for the
earlier working name Tontora. Checks for Gydust (trademark, domain, Play
Store, handles) are **to run**.

## Step 2: checks (run, or marked to run)

| check | where | Tontora (earlier working name) |
| --- | --- | --- |
| the web | web search "Tontora app", 2026-12-22 | no anime or video app named Tontora found. Results: a Japanese university triathlon club site ("Tontora"), a ramen shop asset on Steam Workshop, a Japanese restaurant. No conflict in this category |
| Google Play | store search "tontora", 2026-12-22 | no app named Tontora in the results |
| domain DNS | A record lookup, 2026-12-22 | tontora.com, tontora.app, tontora.id, tontora.web.id: no A record answers. Availability not confirmed (no registrar check run) |
| X handle | web search, 2026-12-22 | @tontora_toh is a Japanese triathlon club; pick another handle if ever needed |
| US trademark | tmsearch.uspto.gov, classes 9 and 42 | to run |
| EU trademark | euipo.europa.eu / TMview | to run |
| Canada | ised-isde.canada.ca | to run |
| WIPO | Global Brand Database | to run |
| App Store | exact name search | to run |
| Instagram, TikTok, GitHub | handle search | to run |

Screening only, not legal clearance. The app is personal and stays off stores.

## Step 3: palette

The original's brand colours were not measured (no screenshot was colour
picked), so `brand.json` has an empty `colors` list. The placeholder palette
from replica-design is kept as the final palette: dark ink background with a
mango accent (a warm family, not a blue/purple streaming-app look).

Roles (same as `replica/design/tokens.json`): bg #0e1014, surface #171a21,
surface-2 #1f232c, border #2a303c, border-input #4a5366, text #f3f5f9,
text-muted #a5adbd, accent #ffb224, accent-hover #ffc14d, on-accent #1c1300,
danger #ff6b6b, success #3ddc97, warning #f6c453.

`contrast.py replica/design/tokens.json`: 16 pairs, 0 AA failures (see final
run in the build summary).

## Step 4: logo brief

- Idea: a play triangle inside a rounded tile with a small dot, like a
  "watched" marker. One line: "press play, keep your place".
- Mark type: symbol plus wordmark. Symbol: rounded square, mango gradient,
  dark play triangle, small ink dot top-right. Wordmark: "Gydust" in the
  system sans, bold, tight tracking.
- Must work at 16px (favicon) and as a 1024px app icon; no transparency in
  the 1024 icon for iOS (this app is Android-only, the PNG is still opaque).
- Deliverables: `public/icon.svg` (source), `public/icons/icon-192.png`,
  `public/icons/icon-512.png`, `replica/brand/icon-1024.png`, Android mipmaps
  replaced in `android/app/src/main/res/mipmap-*/ic_launcher*.png`.
- Must not resemble the original's mark: no copied shape, colour pair or
  letterform. Not compared side by side with the original's icon (that icon
  was not downloaded) - check by eye before any public use.

## Step 5: voice

Three words: **ramah** (warm, not chatty), **langsung** (direct, not blunt),
**tenang** (calm, not flat).

Do / don't:
- Do say what happened and what to do next. Don't blame the user.
- Do use short Indonesian sentences. Don't mix English UI words ("source" is
  "sumber", "watchlist" is "daftar tonton").
- Do keep errors plain ("Tautan harus mulai dengan http:// atau https://").
  Don't show raw codes alone.
- Do say "kamu". Don't say "Anda" or "user".
- Do be honest about limits ("File perangkat hanya bisa diputar selama sesi
  ini"). Don't promise what the app cannot do.

Ten most-seen strings, as shipped:
1. Greeting: "Halo" / "Lanjutkan tontonan atau cari judul baru."
2. Search placeholder: "Cari judul atau genre..."
3. Follow button: "Ikuti" / "Diikuti"
4. Empty home: "Belum ada tontonan" - "Cari anime, buka detailnya, lalu tambahkan tautan video pertamamu."
5. No source: "Belum ada sumber untuk episode ini."
6. Add source CTA: "Tambah sumber video"
7. Source form hint: "Tautan .m3u8 (HLS) atau .mp4. Pakai sumber yang kamu punya hak untuk tonton."
8. Player error: "Video tidak bisa diputar. Periksa tautan sumber atau coba sumber lain."
9. Saved: "Sumber ditambahkan" / "Disimpan ke rak offline"
10. Updates empty: "Belum ada yang diikuti" - "Buka anime lalu tekan Ikuti. Episode barunya akan muncul di sini."

## Step 6: sweep

`python3 replica/tools/sweep.py . --config replica/brand.json` -> see build
summary (expected clean: no "Wibuku" name, domain or colour in the app code).
