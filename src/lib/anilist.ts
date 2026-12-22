import type { AiringItem, Anime, Media } from "./types";
import { displayTitle, stripHtml } from "./format";

const ENDPOINT = "https://graphql.anilist.co";
const CACHE_PREFIX = "gydust.cache.v1.";
const TTL = 10 * 60 * 1000;

export class CatalogError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogError";
  }
}

function cacheGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const e = JSON.parse(raw) as { at: number; data: T };
    if (!e || Date.now() - e.at > TTL) return null;
    return e.data;
  } catch {
    return null;
  }
}

function cacheSet<T>(key: string, data: T) {
  try {
    if (key.length > 190) return;
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Cache is best effort; a full storage must not break reading.
  }
}

async function query<T>(name: string, q: string, variables: Record<string, unknown>): Promise<T> {
  const key = name + ":" + JSON.stringify(variables);
  const hit = cacheGet<T>(key);
  if (hit) return hit;
  let res: Response;
  try {
    const init: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: q, variables }),
    };
    res = await fetch(ENDPOINT, init);
  } catch {
    throw new CatalogError("Tidak bisa terhubung ke katalog. Periksa koneksi lalu coba lagi.");
  }
  if (res.status === 429) throw new CatalogError("Katalog sedang sibuk. Tunggu sebentar lalu coba lagi.");
  if (!res.ok) throw new CatalogError(`Katalog membalas dengan kode ${res.status}. Coba lagi.`);
  let json: { data?: T; errors?: { message?: string }[] };
  try {
    json = (await res.json()) as { data?: T; errors?: { message?: string }[] };
  } catch {
    throw new CatalogError("Jawaban katalog tidak bisa dibaca.");
  }
  if (!json.data) throw new CatalogError(json.errors?.[0]?.message || "Jawaban katalog tidak dikenali.");
  cacheSet(key, json.data);
  return json.data;
}

const LITE = `
  id
  title { romaji english native }
  coverImage { large extraLarge color }
  format
  episodes
  averageScore
  seasonYear
  status
  genres
  nextAiringEpisode { episode airingAt }
`;

const PAGE = `query ($page: Int, $perPage: Int, $sort: [MediaSort], $search: String, $genre: String, $season: MediaSeason, $seasonYear: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage }
    media(type: ANIME, isAdult: false, sort: $sort, search: $search, genre: $genre, season: $season, seasonYear: $seasonYear) {
      ${LITE}
    }
  }
}`;

const DETAIL = `query ($id: Int) {
  Media(id: $id, type: ANIME) {
    ${LITE}
    bannerImage
    description(asHtml: false)
    duration
    studios(isMain: true) { nodes { name } }
    recommendations(perPage: 6, sort: RATING_DESC) {
      nodes { mediaRecommendation { id title { romaji english native } coverImage { large extraLarge } } }
    }
  }
}`;

const SCHEDULE = `query ($from: Int, $to: Int) {
  Page(page: 1, perPage: 50) {
    airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: TIME) {
      episode
      airingAt
      media { id title { romaji english native } coverImage { large extraLarge } }
    }
  }
}`;

const BY_IDS = `query ($ids: [Int]) {
  Page(page: 1, perPage: 50) {
    pageInfo { hasNextPage }
    media(id_in: $ids, type: ANIME, isAdult: false) {
      ${LITE}
    }
  }
}`;

type PageData = { Page: { pageInfo: { hasNextPage: boolean }; media: Media[] } };

export function toAnime(m: Media): Anime {
  const cover = m.coverImage?.extraLarge || m.coverImage?.large || "";
  return {
    id: m.id,
    title: displayTitle(m.title),
    titleNative: m.title?.native || "",
    cover,
    banner: m.bannerImage || "",
    color: m.coverImage?.color || "",
    episodes: m.episodes ?? null,
    duration: m.duration ?? null,
    status: m.status || "",
    year: m.seasonYear ?? null,
    score: m.averageScore ?? null,
    format: m.format || "",
    genres: m.genres ?? [],
    synopsis: stripHtml(m.description),
    studio: m.studios?.nodes?.[0]?.name || "",
    nextEp: m.nextAiringEpisode
      ? { episode: m.nextAiringEpisode.episode, airingAt: m.nextAiringEpisode.airingAt }
      : null,
    recommendations: (m.recommendations?.nodes || [])
      .map((n) => n.mediaRecommendation)
      .filter((r): r is Media => Boolean(r))
      .map((r) => ({
        id: r.id,
        title: displayTitle(r.title),
        cover: r.coverImage?.extraLarge || r.coverImage?.large || "",
      })),
  };
}

export function currentSeason(now = new Date()): { season: string; year: number } {
  const m = now.getMonth();
  const season = m < 3 ? "WINTER" : m < 6 ? "SPRING" : m < 9 ? "SUMMER" : "FALL";
  return { season, year: now.getFullYear() };
}

export async function getHomeRows(): Promise<{ trending: Anime[]; season: Anime[]; top: Anime[] }> {
  const { season, year } = currentSeason();
  const [t, s, top] = await Promise.all([
    query<PageData>("trending", PAGE, { page: 1, perPage: 12, sort: ["TRENDING_DESC"] }),
    query<PageData>(`season:${season}:${year}`, PAGE, {
      page: 1,
      perPage: 12,
      sort: ["POPULARITY_DESC"],
      season,
      seasonYear: year,
    }),
    query<PageData>("top", PAGE, { page: 1, perPage: 12, sort: ["SCORE_DESC"] }),
  ]);
  return {
    trending: t.Page.media.map(toAnime),
    season: s.Page.media.map(toAnime),
    top: top.Page.media.map(toAnime),
  };
}

export async function searchAnime(opts: {
  search?: string;
  genre?: string;
  page?: number;
}): Promise<{ items: Anime[]; hasNext: boolean }> {
  const search = (opts.search || "").trim();
  const genre = (opts.genre || "").trim();
  const page = opts.page || 1;
  const variables: Record<string, unknown> = { page, perPage: 24 };
  if (search) variables.search = search;
  if (genre) variables.genre = genre;
  variables.sort = search ? ["SEARCH_MATCH", "POPULARITY_DESC"] : ["POPULARITY_DESC"];
  const data = await query<PageData>("search", PAGE, variables);
  return { items: data.Page.media.map(toAnime), hasNext: Boolean(data.Page.pageInfo?.hasNextPage) };
}

export async function getAnime(id: number): Promise<Anime> {
  const data = await query<{ Media: Media | null }>("detail", DETAIL, { id });
  if (!data.Media) throw new CatalogError("Anime tidak ditemukan di katalog.");
  return toAnime(data.Media);
}

export async function getSchedule(fromSec: number, toSec: number): Promise<AiringItem[]> {
  const data = await query<{
    Page: {
      airingSchedules: {
        episode: number;
        airingAt: number;
        media: { id: number; title: Media["title"]; coverImage?: { large?: string | null; extraLarge?: string | null } };
      }[];
    };
  }>("schedule", SCHEDULE, { from: Math.floor(fromSec), to: Math.floor(toSec) });
  const seen = new Set<string>();
  const out: AiringItem[] = [];
  for (const s of data.Page.airingSchedules) {
    const k = `${s.media.id}:${s.episode}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({
      animeId: s.media.id,
      episode: s.episode,
      airingAt: s.airingAt,
      title: displayTitle(s.media.title),
      cover: s.media.coverImage?.extraLarge || s.media.coverImage?.large || "",
    });
  }
  return out;
}

export async function getMediaByIds(ids: number[]): Promise<Anime[]> {
  if (!ids.length) return [];
  const data = await query<PageData>("byids", BY_IDS, { ids });
  return data.Page.media.map(toAnime);
}

export function clearCatalogCache() {
  try {
    const drop: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) drop.push(k);
    }
    drop.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
