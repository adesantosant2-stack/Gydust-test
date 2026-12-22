# Launch plan: Gydust (personal)

Gydust is for one person on one Android phone. There is no public launch, no
waitlist and no store submission. This is the install plan.

## Before install
- APK built: `android/app/build/outputs/apk/debug/app-debug.apk` (debug
  signed, installs on Android 7.0+ (minSdk 24)).
- Copy the APK to the phone, allow "install unknown apps" for the file
  manager, tap install. Or `adb install app-debug.apk` with USB debugging on.
- No accounts, keys or services to create.

## After install, first 10 minutes
1. Open Gydust; check Beranda loads the three rows.
2. Search a title, open detail, press Ikuti.
3. Open episode 1, "Tambah sumber video", paste your own .m3u8/.mp4 link.
4. Play, pause, leave; reopen Beranda and see the "Lanjutkan menonton" card.
5. Check Pembaruan and Jadwal.
6. Settings: export a backup file and keep it.

## Analytics and error tracking
None. A personal local app sends no analytics. Errors show in the UI and in
`chrome://inspect` (WebView console) when the phone is connected to a desktop.

## Feedback
The only user is the owner. Notes go into `replica/bugs.md` if something
breaks. Nothing from the original's reviews is used as marketing.
