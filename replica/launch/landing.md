# Landing page: Gydust

Built as `#/about` in the app (linked from Pengaturan). Personal app: there
is no public launch, the page documents the product for its one user.

## 1. Hero
- Headline: "Nonton anime dari sumbermu sendiri, tanpa iklan dan tanpa akun."
- One line under it: "Gydust adalah aplikasi pribadi untuk Android. Katalognya
  rapi, pemutarnya sederhana, dan semua datamu tinggal di HP."
- One button: "Buka Beranda".
- Screenshot of the real product: `replica/clone-screens/S01.png`.

## 2. The problem
- Iklan dan kunci episode memotong tontonan. (Paraphrase of the ad/key theme.)
- Ganti email atau keluar akun, riwayat dan langganan bisa hilang. Lalu ada
  minigame, chat global, dan klan yang tidak ada hubungannya dengan menonton.
  (Paraphrase of the paywall, progress-loss and minigame themes; no reviewer
  is quoted.)

## 3. How it works (three steps, from the core flow)
1. Cari judul di katalog publik, lalu buka detailnya.
2. Tekan Ikuti untuk menyimpannya di daftar tonton.
3. Tambahkan tautan video milikmu (.m3u8 atau .mp4). Posisi tontonan tersimpan
   otomatis.

## 4. Features (each tied to a fix in fixes.md)
- Tanpa iklan dan tanpa akun (fix 1)
- Lanjut menonton (fix 2, core parity)
- Daftar tonton dan pembaruan (fix 4)
- Jadwal rilis lokal (parity)
- Rak offline (fix 5)
- Cadangan data (fix 2)

## 5. Pricing
Gratis. Personal use only; no subscription, coins or in-app purchases.

## 6. FAQ (in the page)
- Apakah Gydust menyediakan video anime? (No; user adds own sources.)
- Apakah dataku dikirim ke server? (No; only the public AniList read.)
- Kenapa satu episode punya beberapa sumber?
- Apakah ada notifikasi push? (Not yet; updates page and bell count.)

## 7. Final call to action
"Buka Beranda" button at the top hero; bottom of page links back to the app.

Contrast check: the page uses only tokens; the same token file passes AA
(see build summary).
