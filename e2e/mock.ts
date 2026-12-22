import type { Page } from "@playwright/test";

/* Fake AniList catalogue for the end-to-end tests. The app never calls the real
   API during tests. Shapes match the fields the app asks for. */

type MediaFixture = {
  id: number;
  title: { romaji: string; english: string; native: string };
  coverImage: { large: string; extraLarge: string; color: string };
  color: string;
  format: string;
  episodes: number | null;
  averageScore: number | null;
  seasonYear: number | null;
  status: string;
  genres: string[];
  nextAiringEpisode: { episode: number; airingAt: number } | null;
  bannerImage?: string;
  description?: string;
  duration?: number;
  studios?: { nodes: { name: string }[] };
  recommendations?: { nodes: { mediaRecommendation: { id: number; title: MediaFixture["title"]; coverImage: { large: string; extraLarge: string } } }[] };
};

const NOW = Math.floor(Date.now() / 1000);

const ONE_PIECE: MediaFixture = {
  id: 21,
  title: { romaji: "One Piece", english: "One Piece", native: "ワンピース" },
  coverImage: { large: "", extraLarge: "", color: "#e8b23a" },
  color: "#e8b23a",
  format: "TV",
  episodes: 12,
  averageScore: 88,
  seasonYear: 1999,
  status: "RELEASING",
  genres: ["Action", "Adventure"],
  nextAiringEpisode: { episode: 13, airingAt: NOW + 3600 },
  bannerImage: "",
  duration: 24,
  description: "Kru topi jerami berlayar mencari harta karun.<br><br>" + "Sinopsis panjang untuk menguji lipatan teks. ".repeat(10),
  studios: { nodes: [{ name: "Studio Contoh" }] },
  recommendations: {
    nodes: [
      {
        mediaRecommendation: {
          id: 154587,
          title: { romaji: "Sousou no Frieren", english: "Frieren: Beyond Journey's End", native: "葬送のフリーレン" },
          coverImage: { large: "", extraLarge: "" },
        },
      },
    ],
  },
};

const FRIEREN: MediaFixture = {
  id: 154587,
  title: { romaji: "Sousou no Frieren", english: "Frieren: Beyond Journey's End", native: "葬送のフリーレン" },
  coverImage: { large: "", extraLarge: "", color: "#6fa8dc" },
  color: "#6fa8dc",
  format: "TV",
  episodes: 28,
  averageScore: 94,
  seasonYear: 2023,
  status: "FINISHED",
  genres: ["Adventure", "Drama", "Fantasy"],
  nextAiringEpisode: null,
  bannerImage: "",
  duration: 24,
  description: "Penyihir elf mengenang perjalanan panjang.",
  studios: { nodes: [{ name: "Studio Kedua" }] },
  recommendations: { nodes: [] },
};

const ALL = [ONE_PIECE, FRIEREN];

export type MockOptions = { failHome?: boolean; failDetail?: boolean };

export async function mockAniList(page: Page, opts: MockOptions = {}) {
  await page.route("https://graphql.anilist.co/**", async (route) => {
    let body: { query?: string; variables?: Record<string, unknown> } = {};
    try {
      body = JSON.parse(route.request().postData() || "{}");
    } catch {
      // fall through to an empty answer
    }
    const q = body.query || "";
    const v = body.variables || {};
    const reply = (data: unknown) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data }) });

    if (q.includes("airingSchedules")) {
      const midnight = new Date();
      midnight.setHours(0, 0, 0, 0);
      const t0 = Math.floor(midnight.getTime() / 1000);
      return reply({
        Page: {
          airingSchedules: [
            { episode: 13, airingAt: t0 + 20 * 3600, media: { id: 21, title: ONE_PIECE.title, coverImage: ONE_PIECE.coverImage } },
            { episode: 28, airingAt: t0 + 32 * 3600, media: { id: 154587, title: FRIEREN.title, coverImage: FRIEREN.coverImage } },
          ],
        },
      });
    }
    if (q.includes("id_in")) {
      const ids = (v.ids as number[]) || [];
      return reply({ Page: { pageInfo: { hasNextPage: false }, media: ALL.filter((m) => ids.includes(m.id)) } });
    }
    if (q.includes("Media(id:")) {
      if (opts.failDetail) return route.fulfill({ status: 502, contentType: "application/json", body: "{}" });
      const m = ALL.find((x) => x.id === v.id) || null;
      return reply({ Media: m });
    }
    // home rows and search
    if (opts.failHome) return route.fulfill({ status: 500, contentType: "application/json", body: "{}" });
    const search = String(v.search || "").toLowerCase();
    const genre = String(v.genre || "");
    let list = ALL;
    if (search) list = list.filter((m) => `${m.title.english} ${m.title.romaji}`.toLowerCase().includes(search));
    if (genre) list = list.filter((m) => m.genres.includes(genre));
    return reply({ Page: { pageInfo: { hasNextPage: false }, media: list } });
  });
}

export async function seedProgress(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "gydust.v1.progress",
      JSON.stringify([
        {
          animeId: 21,
          episode: 2,
          position: 600,
          duration: 1440,
          finished: false,
          title: "One Piece",
          cover: "",
          updatedAt: Date.now(),
        },
      ]),
    );
  });
}
