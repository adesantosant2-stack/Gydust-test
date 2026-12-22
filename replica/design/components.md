# Components: Gydust design system

Tokens in `tokens.json`; CSS custom properties in `src/styles/tokens.css`.
Roles only, no raw hex in components. Primitives live in
`src/components/ui.tsx` and render at `#/design` for review.

## Button
- variants: `primary` (accent bg), `secondary` (surface-2 bg, border), `ghost`
  (transparent), `danger` (danger text, danger border)
- sizes: `sm` 36px, `md` 44px, `lg` 48px (touch minimum 44px)
- states: default, hover, active (translateY 1px), focus-visible (2px accent
  ring, 2px offset), disabled (opacity .5, no pointer), loading (spinner +
  `aria-busy`, label kept for screen readers)
- tokens: bg accent, text on-accent, radius md, font sm/600
- a11y: real `<button>`, visible focus, `type` defaults to `button` except
  forms
- used on: all screens

## BottomNav
- 4 tabs: Beranda, Cari, Saya, Jadwal. Fixed at the bottom, safe-area padded
- states: default, active (`aria-current="page"`, accent icon + label)
- tokens: surface bg, border top, `bottomNavHeight` 64px
- a11y: `<nav aria-label="Navigasi utama">`, links with visible text, 44px hit
- used on: S01, S02, S05, S06, S07

## TopBar
- title, optional back button, bell with count badge, settings gear
- states: default; bell has unread state (accent dot + count)
- a11y: back button is a real button with name "Kembali"; bell name includes
  the count ("Pembaruan, 3 baru")
- used on: all screens

## SearchField
- icon left, clear button right, `type="search"`, `enterkeyhint="search"`
- states: empty, typing, disabled, focus-visible ring
- tokens: surface bg, border-input, radius full, height 44px
- a11y: `<label class="sr-only">`, clear button name "Hapus pencarian"
- used on: S01, S02

## Chip
- pill toggle; used for genres and weekdays
- states: default, selected (`aria-pressed="true"`, accent bg on-accent text),
  focus-visible
- used on: S02, S07

## PosterCard
- variants: `grid` (fill column, 2:3 cover), `row` (fixed 132px wide in a
  horizontal scroller)
- shows cover image with `alt` = title; score badge; fallback gradient with
  the title initial if the image fails
- states: default, hover (lift), focus-visible, loading skeleton
- a11y: one link with accessible name = title, badge text is part of the name
- used on: S01, S02, S05, S06, S08

## SectionRow
- header (title + "Lihat semua" when a link exists), horizontal scroller
- states: loading (3 skeleton cards), empty (hidden unless it is the only
  row), error (inline retry), filled
- used on: S01

## Skeleton
- text line, poster block, detail block; shimmer disabled under
  `prefers-reduced-motion`
- `aria-hidden="true"`; the loading container has `role="status"` + text
- used on: all data screens

## EmptyState
- icon, title, one-line body, optional action button
- used on: S01 (first run), S02 (no results), S05, S06, S08, S07 (empty day)

## ErrorState
- message in plain Indonesian, "Coba lagi" button
- `role="alert"`
- used on: all data screens

## ProgressBar
- thin 4px bar, accent fill; `role="progressbar"` with values
- used on: S01 continue row, S05, S03 episode tile

## EpisodeTile
- number, title, flags: watched (check), current (accent border), progress bar
- states: default, watched, current, focus-visible
- actions: open player (main tap), mark watched (small toggle button with
  name "Tandai episode N selesai" / "Batalkan tanda episode N")
- used on: S03, S04

## Dialog / Sheet
- native `<dialog>` element with `showModal()`; title, body, close button
- focus trap by the browser, Escape closes, backdrop click closes
- used on: S04 source form, S09 clear confirm

## SourceForm
- fields: URL input (required, must be http/https), label input (optional)
- states: idle, invalid (inline error with `aria-describedby`), saving
- a11y: labels, error announced with `role="alert"`
- used on: S04

## Toast
- live region (`role="status"`), auto hides after 3.5 s, dismiss button
- kinds: info, success, error
- used on: all screens

## Input
- label above, hint/error below, `aria-invalid`, 44px height
- used on: S02, S04, S09
