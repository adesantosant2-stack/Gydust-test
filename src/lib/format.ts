import type { Title } from "./types";

export function displayTitle(t: Title | undefined | null): string {
  if (!t) return "Tanpa judul";
  return t.english || t.romaji || t.native || "Tanpa judul";
}

export function stripHtml(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function fmtDuration(sec: number): string {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor(sec / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const dayLong = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" });
const dayShort = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" });
const clock = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" });

export const fmtDayLong = (ts: number) => dayLong.format(new Date(ts));
export const fmtDayShort = (ts: number) => dayShort.format(new Date(ts));
export const fmtClock = (ts: number) => clock.format(new Date(ts));
export const fmtDateTime = (ts: number) => `${dayShort.format(new Date(ts))} ${clock.format(new Date(ts))}`;

export function statusLabel(status: string): string {
  switch (status) {
    case "RELEASING":
      return "Sedang tayang";
    case "FINISHED":
      return "Tamat";
    case "NOT_YET_RELEASED":
      return "Belum tayang";
    case "HIATUS":
      return "Jeda";
    case "CANCELLED":
      return "Dibatalkan";
    default:
      return status || "Tidak diketahui";
  }
}

export function formatLabel(format: string): string {
  switch (format) {
    case "TV":
      return "TV";
    case "TV_SHORT":
      return "TV pendek";
    case "MOVIE":
      return "Film";
    case "SPECIAL":
      return "Spesial";
    case "OVA":
      return "OVA";
    case "ONA":
      return "ONA";
    case "MUSIC":
      return "Musik";
    default:
      return format || "Lainnya";
  }
}

export const GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
  "Mecha",
];
