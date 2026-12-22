export type Title = { romaji?: string | null; english?: string | null; native?: string | null };

export type Media = {
  id: number;
  title: Title;
  coverImage?: { large?: string | null; extraLarge?: string | null; color?: string | null } | null;
  bannerImage?: string | null;
  color?: string | null;
  episodes?: number | null;
  duration?: number | null;
  status?: string | null;
  seasonYear?: number | null;
  averageScore?: number | null;
  format?: string | null;
  genres?: string[] | null;
  description?: string | null;
  nextAiringEpisode?: { episode: number; airingAt: number } | null;
  studios?: { nodes?: { name: string }[] } | null;
  recommendations?: { nodes?: { mediaRecommendation?: Media | null }[] } | null;
};

export type Anime = {
  id: number;
  title: string;
  titleNative: string;
  cover: string;
  banner: string;
  color: string;
  episodes: number | null;
  duration: number | null;
  status: string;
  year: number | null;
  score: number | null;
  format: string;
  genres: string[];
  synopsis: string;
  studio: string;
  nextEp: { episode: number; airingAt: number } | null;
  recommendations: { id: number; title: string; cover: string }[];
};

export type AiringItem = {
  animeId: number;
  episode: number;
  airingAt: number;
  title: string;
  cover: string;
};
