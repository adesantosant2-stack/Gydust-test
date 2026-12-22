import { useSyncExternalStore } from "react";

export type Favorite = {
  animeId: number;
  title: string;
  cover: string;
  color: string;
  episodes: number;
  addedAt: number;
};

export type ProgressRow = {
  animeId: number;
  episode: number;
  position: number;
  duration: number;
  finished: boolean;
  title: string;
  cover: string;
  updatedAt: number;
};

export type SourceRow = {
  animeId: number;
  episode: number;
  url: string;
  label: string;
  kind: "url" | "file";
  addedAt: number;
};

export type OfflineRow = {
  animeId: number;
  episode: number;
  title: string;
  cover: string;
  url: string;
  savedAt: number;
};

export type Settings = { displayName: string; autoplayNext: boolean };

const P = "gydust.v1.";
const UPDATED_KEY = "updatedAt";
const FINISH_RATIO = 0.92;

const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version += 1;
  listeners.forEach((l) => l());
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(P + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(P + key, JSON.stringify(value));
    localStorage.setItem(P + UPDATED_KEY, String(Date.now()));
  } catch {
    // Storage full or blocked: keep the in-memory view working, the UI shows the error toast.
  }
  emit();
}

/** Time of the last local data change; Drive sync compares it with the copy in Drive. */
export function getUpdatedAt(): number {
  return read<number>(UPDATED_KEY, 0) || 0;
}

/** Lets background services (Drive auto sync) react to data changes. */
export function onStoreChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useStoreVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key.startsWith(P)) emit();
  });
}

// ------------------------------------------------------------------ favorites

export function getFavorites(): Favorite[] {
  return read<Favorite[]>("favorites", []).slice().sort((a, b) => b.addedAt - a.addedAt);
}

export function isFavorite(animeId: number): boolean {
  return read<Favorite[]>("favorites", []).some((f) => f.animeId === animeId);
}

export function toggleFavorite(anime: { id: number; title: string; cover: string; color: string; episodes: number | null }): boolean {
  const list = read<Favorite[]>("favorites", []);
  const idx = list.findIndex((f) => f.animeId === anime.id);
  if (idx >= 0) {
    list.splice(idx, 1);
    write("favorites", list);
    return false;
  }
  list.push({
    animeId: anime.id,
    title: anime.title,
    cover: anime.cover,
    color: anime.color,
    episodes: anime.episodes ?? 0,
    addedAt: Date.now(),
  });
  write("favorites", list);
  return true;
}

// ------------------------------------------------------------------- progress

export function getProgress(animeId: number, episode: number): ProgressRow | undefined {
  return read<ProgressRow[]>("progress", []).find((p) => p.animeId === animeId && p.episode === episode);
}

export function getHistory(): ProgressRow[] {
  return read<ProgressRow[]>("progress", []).slice().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getContinue(): ProgressRow[] {
  return getHistory().filter((p) => !p.finished && p.position > 5);
}

export function getWatchedEpisodes(animeId: number): number[] {
  return read<ProgressRow[]>("progress", [])
    .filter((p) => p.animeId === animeId && p.finished)
    .map((p) => p.episode)
    .sort((a, b) => a - b);
}

export function getMaxWatched(animeId: number): number {
  const eps = getWatchedEpisodes(animeId);
  return eps.length ? eps[eps.length - 1] : 0;
}

export function saveProgress(
  animeId: number,
  episode: number,
  position: number,
  duration: number,
  meta: { title: string; cover: string },
): ProgressRow {
  if (!isFinite(position) || position < 0) position = 0;
  if (!isFinite(duration) || duration < 0) duration = 0;
  const clamped = duration > 0 ? Math.min(position, duration) : position;
  const finished = duration > 0 ? clamped / duration >= FINISH_RATIO : false;
  const rows = read<ProgressRow[]>("progress", []);
  const row: ProgressRow = {
    animeId,
    episode,
    position: Math.round(clamped * 10) / 10,
    duration: Math.round(duration * 10) / 10,
    finished,
    title: meta.title,
    cover: meta.cover,
    updatedAt: Date.now(),
  };
  const idx = rows.findIndex((p) => p.animeId === animeId && p.episode === episode);
  if (idx >= 0) rows[idx] = row;
  else rows.push(row);
  write("progress", rows);
  return row;
}

export function setWatched(animeId: number, episode: number, watched: boolean, meta: { title: string; cover: string }) {
  const rows = read<ProgressRow[]>("progress", []);
  const idx = rows.findIndex((p) => p.animeId === animeId && p.episode === episode);
  if (watched) {
    const existing = idx >= 0 ? rows[idx] : undefined;
    const duration = existing && existing.duration > 0 ? existing.duration : 1;
    const row: ProgressRow = {
      animeId,
      episode,
      position: duration,
      duration,
      finished: true,
      title: existing?.title || meta.title,
      cover: existing?.cover || meta.cover,
      updatedAt: Date.now(),
    };
    if (idx >= 0) rows[idx] = row;
    else rows.push(row);
  } else if (idx >= 0) {
    rows.splice(idx, 1);
  }
  write("progress", rows);
}

export function removeProgress(animeId: number, episode: number) {
  write("progress", read<ProgressRow[]>("progress", []).filter((p) => !(p.animeId === animeId && p.episode === episode)));
}

// -------------------------------------------------------------------- sources

export function sourcesFor(animeId: number, episode: number): SourceRow[] {
  return read<SourceRow[]>("sources", [])
    .filter((s) => s.animeId === animeId && s.episode === episode)
    .sort((a, b) => a.addedAt - b.addedAt);
}

export function addSource(animeId: number, episode: number, url: string, label: string, kind: "url" | "file" = "url"): SourceRow {
  const rows = read<SourceRow[]>("sources", []);
  const clean = url.trim();
  const existing = rows.find((s) => s.animeId === animeId && s.episode === episode && s.url === clean);
  if (existing) return existing;
  const row: SourceRow = { animeId, episode, url: clean, label: label.trim() || "Sumber utama", kind, addedAt: Date.now() };
  rows.push(row);
  write("sources", rows);
  return row;
}

export function removeSource(animeId: number, episode: number, url: string) {
  write("sources", read<SourceRow[]>("sources", []).filter((s) => !(s.animeId === animeId && s.episode === episode && s.url === url)));
}

// -------------------------------------------------------------------- offline

export function getOffline(): OfflineRow[] {
  return read<OfflineRow[]>("offline", []).slice().sort((a, b) => b.savedAt - a.savedAt);
}

export function isOffline(animeId: number, episode: number): boolean {
  return read<OfflineRow[]>("offline", []).some((o) => o.animeId === animeId && o.episode === episode);
}

export function toggleOffline(animeId: number, episode: number, meta: { title: string; cover: string }): boolean {
  const rows = read<OfflineRow[]>("offline", []);
  const idx = rows.findIndex((o) => o.animeId === animeId && o.episode === episode);
  if (idx >= 0) {
    rows.splice(idx, 1);
    write("offline", rows);
    return false;
  }
  const src = sourcesFor(animeId, episode)[0];
  rows.push({ animeId, episode, title: meta.title, cover: meta.cover, url: src?.url || "", savedAt: Date.now() });
  write("offline", rows);
  return true;
}

// ------------------------------------------------------------------- settings

export function getSettings(): Settings {
  return read<Settings>("settings", { displayName: "", autoplayNext: true });
}

export function saveSettings(partial: Partial<Settings>) {
  write("settings", { ...getSettings(), ...partial });
}

// ------------------------------------------------------------ backup and reset

export function exportData(): string {
  return JSON.stringify(
    {
      app: "gydust",
      version: 1,
      exportedAt: new Date().toISOString(),
      updatedAt: getUpdatedAt(),
      favorites: read<Favorite[]>("favorites", []),
      progress: read<ProgressRow[]>("progress", []),
      sources: read<SourceRow[]>("sources", []),
      offline: read<OfflineRow[]>("offline", []),
      settings: getSettings(),
    },
    null,
    2,
  );
}

export function importData(
  text: string,
  opts: { useUpdatedAt?: boolean } = {},
): { ok: true; counts: string } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "File bukan JSON yang valid." };
  }
  if (!data || typeof data !== "object") return { ok: false, error: "Isi file tidak dikenali." };
  const d = data as Record<string, unknown>;
  if (d.app !== "gydust") return { ok: false, error: "File ini bukan cadangan Gydust." };
  const arr = (v: unknown) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : null);
  const favorites = arr(d.favorites);
  const progress = arr(d.progress);
  const sources = arr(d.sources);
  const offline = arr(d.offline);
  if (!favorites || !progress || !sources || !offline) {
    return { ok: false, error: "Cadangan tidak lengkap. Ekspor ulang dari Gydust." };
  }
  const favRows: Favorite[] = favorites
    .filter((r) => typeof (r as Favorite).animeId === "number" && typeof (r as Favorite).title === "string")
    .map((r) => {
      const f = r as Favorite;
      return { animeId: f.animeId, title: f.title, cover: String(f.cover || ""), color: String(f.color || ""), episodes: Number(f.episodes) || 0, addedAt: Number(f.addedAt) || Date.now() };
    });
  const progRows: ProgressRow[] = progress
    .filter((r) => typeof (r as ProgressRow).animeId === "number" && typeof (r as ProgressRow).episode === "number")
    .map((r) => {
      const p = r as ProgressRow;
      return {
        animeId: p.animeId,
        episode: p.episode,
        position: Number(p.position) || 0,
        duration: Number(p.duration) || 0,
        finished: Boolean(p.finished),
        title: String(p.title || ""),
        cover: String(p.cover || ""),
        updatedAt: Number(p.updatedAt) || Date.now(),
      };
    });
  const srcRows: SourceRow[] = sources
    .filter((r) => typeof (r as SourceRow).animeId === "number" && typeof (r as SourceRow).url === "string")
    .map((r) => {
      const s = r as SourceRow;
      return { animeId: s.animeId, episode: Number(s.episode) || 0, url: s.url, label: String(s.label || "Sumber utama"), kind: s.kind === "file" ? "file" : "url", addedAt: Number(s.addedAt) || Date.now() };
    });
  const offRows: OfflineRow[] = offline
    .filter((r) => typeof (r as OfflineRow).animeId === "number")
    .map((r) => {
      const o = r as OfflineRow;
      return { animeId: o.animeId, episode: Number(o.episode) || 0, title: String(o.title || ""), cover: String(o.cover || ""), url: String(o.url || ""), savedAt: Number(o.savedAt) || Date.now() };
    });
  const st = (d.settings && typeof d.settings === "object" ? d.settings : {}) as Partial<Settings>;
  localStorage.setItem(P + "favorites", JSON.stringify(favRows));
  localStorage.setItem(P + "progress", JSON.stringify(progRows));
  localStorage.setItem(P + "sources", JSON.stringify(srcRows));
  localStorage.setItem(P + "offline", JSON.stringify(offRows));
  localStorage.setItem(P + "settings", JSON.stringify({ displayName: typeof st.displayName === "string" ? st.displayName : "", autoplayNext: st.autoplayNext !== false }));
  const remoteStamp = opts.useUpdatedAt ? Number(d.updatedAt) : NaN;
  const stamp = Number.isFinite(remoteStamp) && remoteStamp > 0 ? remoteStamp : Date.now();
  localStorage.setItem(P + UPDATED_KEY, String(stamp));
  emit();
  return { ok: true, counts: `${favRows.length} daftar, ${progRows.length} riwayat, ${srcRows.length} sumber` };
}

export function clearAll() {
  ["favorites", "progress", "sources", "offline", "settings"].forEach((k) => localStorage.removeItem(P + k));
  localStorage.setItem(P + UPDATED_KEY, String(Date.now()));
  emit();
}
