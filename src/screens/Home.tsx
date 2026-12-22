import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { SectionRow, EmptyState, ProgressBar } from "../components/ui";
import { getHomeRows } from "../lib/anilist";
import { getContinue, getFavorites, getSettings, useStoreVersion } from "../lib/store";
import { fmtDuration } from "../lib/format";
import { msgOf } from "../lib/msg";
import type { Anime } from "../lib/types";

type Rows = { trending: Anime[]; season: Anime[]; top: Anime[] };
type State = { status: "loading" | "ready" | "error"; data?: Rows; error?: string };

export default function HomeScreen() {
  useStoreVersion();
  const [state, setState] = useState<State>({ status: "loading" });
  const [tick, setTick] = useState(0);
  const settings = getSettings();
  const cont = getContinue();
  const favorites = getFavorites();

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    getHomeRows()
      .then((data) => {
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ status: "error", error: msgOf(e, "Gagal memuat katalog.") });
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const loading = state.status === "loading";
  const error = state.status === "error" ? state.error : undefined;
  const retry = () => setTick((t) => t + 1);

  return (
    <div>
      <div className="home-greet">
        <h1>Halo{settings.displayName ? `, ${settings.displayName}` : ""}</h1>
        <p>Lanjutkan tontonan atau cari judul baru.</p>
      </div>

      <div className="home-search">
        <Link to="/search" className="search-shortcut">
          <Search size={18} aria-hidden="true" />
          <span>Cari judul atau genre...</span>
        </Link>
      </div>

      {cont.length > 0 && (
        <section className="section" aria-label="Lanjutkan menonton">
          <div className="section-head">
            <h2>Lanjutkan menonton</h2>
          </div>
          <div className="continue-list">
            {cont.slice(0, 8).map((p) => {
              const pct = p.duration > 0 ? (p.position / p.duration) * 100 : 0;
              return (
                <Link key={`${p.animeId}-${p.episode}`} to={`/watch/${p.animeId}/${p.episode}`} className="continue-card">
                  {p.cover ? (
                    <img src={p.cover} alt="" loading="lazy" />
                  ) : (
                    <div className="poster-fallback" aria-hidden="true">
                      {p.title.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="continue-body">
                    <span className="continue-title">{p.title}</span>
                    <span className="continue-meta">
                      Episode {p.episode} · sisa {fmtDuration(Math.max(0, p.duration - p.position))}
                    </span>
                    <ProgressBar value={pct} label={`Kemajuan ${p.title} episode ${p.episode}`} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {cont.length === 0 && favorites.length === 0 && (
        <EmptyState
          title="Belum ada tontonan"
          body="Cari anime, buka detailnya, lalu tambahkan tautan video pertamamu."
          action={
            <Link to="/search" className="btn btn-primary btn-md">
              Cari anime
            </Link>
          }
        />
      )}

      <SectionRow title="Sedang ramai" items={state.data?.trending || []} loading={loading} error={error} onRetry={retry} />
      <SectionRow title="Populer musim ini" items={state.data?.season || []} loading={loading} error={error} onRetry={retry} />
      <SectionRow title="Skor tertinggi" items={state.data?.top || []} loading={loading} error={error} onRetry={retry} />
    </div>
  );
}
