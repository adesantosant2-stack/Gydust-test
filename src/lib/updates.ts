import { useCallback, useEffect, useState } from "react";
import { getMediaByIds } from "./anilist";
import { getFavorites, getMaxWatched, useStoreVersion } from "./store";

export type UpdateItem = {
  animeId: number;
  title: string;
  cover: string;
  latestAired: number;
  nextEp: { episode: number; airingAt: number } | null;
  maxWatched: number;
  hasNew: boolean;
};

type State = { status: "idle" | "loading" | "ready" | "error"; items: UpdateItem[]; error?: string };

/**
 * New-episode list for followed anime. AniList replaces nextAiringEpisode once
 * an episode has aired, so the latest aired episode is nextAiringEpisode.episode - 1
 * (or the total episode count when the show is finished).
 */
export function useUpdates(): State & { count: number; retry: () => void } {
  const version = useStoreVersion();
  const favorites = getFavorites();
  const key = favorites.map((f) => f.animeId).sort().join(",");
  const [state, setState] = useState<State>({ status: "idle", items: [] });
  const [tick, setTick] = useState(0);
  const retry = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!key) {
      setState({ status: "ready", items: [] });
      return;
    }
    let cancelled = false;
    setState((s) => ({ ...s, status: "loading", error: undefined }));
    const ids = key.split(",").map(Number).filter((n) => Number.isFinite(n));
    getMediaByIds(ids)
      .then((list) => {
        if (cancelled) return;
        const items: UpdateItem[] = list.map((a) => {
          const latestAired = a.nextEp ? Math.max(0, a.nextEp.episode - 1) : a.episodes ?? 0;
          const maxWatched = getMaxWatched(a.id);
          return {
            animeId: a.id,
            title: a.title,
            cover: a.cover,
            latestAired,
            nextEp: a.nextEp,
            maxWatched,
            hasNew: latestAired > maxWatched,
          };
        });
        items.sort((x, y) => Number(y.hasNew) - Number(x.hasNew));
        setState({ status: "ready", items });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setState({ status: "error", items: [], error: e instanceof Error ? e.message : "Gagal memuat pembaruan." });
      });
    return () => {
      cancelled = true;
    };
  }, [key, tick, version]);

  return { ...state, count: state.items.filter((i) => i.hasNew).length, retry };
}
