import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bookmark, BookmarkCheck, Check } from "lucide-react";
import { Button, ErrorState, PosterCard, ProgressBar } from "../components/ui";
import { getAnime } from "../lib/anilist";
import { getHistory, getWatchedEpisodes, isFavorite, setWatched, toggleFavorite, useStoreVersion } from "../lib/store";
import { fmtDuration, formatLabel, statusLabel } from "../lib/format";
import { msgOf } from "../lib/msg";
import { toast } from "../lib/toast";
import type { Anime } from "../lib/types";

type State = { status: "loading" | "ready" | "error"; anime?: Anime; error?: string };

export default function DetailScreen() {
  const { id } = useParams();
  const animeId = Number(id);
  const [state, setState] = useState<State>({ status: "loading" });
  const [tick, setTick] = useState(0);
  const [expanded, setExpanded] = useState(false);
  useStoreVersion();

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    getAnime(animeId)
      .then((anime) => {
        if (!cancelled) setState({ status: "ready", anime });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ status: "error", error: msgOf(e, "Gagal memuat detail anime.") });
      });
    return () => {
      cancelled = true;
    };
  }, [animeId, tick]);

  if (state.status === "loading") {
    return (
      <div aria-busy="true">
        <div className="skeleton" style={{ height: 180, marginBottom: "var(--sp-4)" }} aria-hidden="true" />
        <div className="row" style={{ alignItems: "flex-start", marginBottom: "var(--sp-4)" }}>
          <div className="skeleton" style={{ width: 112, height: 168 }} aria-hidden="true" />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "var(--sp-2)" }} aria-hidden="true">
            <div className="skeleton-line wide" style={{ height: 22 }} />
            <div className="skeleton-line" style={{ height: 14 }} />
            <div className="skeleton-line" style={{ height: 14, width: "60%" }} />
          </div>
        </div>
        <span className="sr-only" role="status">
          Memuat detail anime
        </span>
      </div>
    );
  }

  if (state.status === "error" || !state.anime) {
    return <ErrorState message={state.error || "Gagal memuat detail anime."} onRetry={() => setTick((t) => t + 1)} />;
  }

  const a = state.anime;
  const fav = isFavorite(a.id);
  const watched = getWatchedEpisodes(a.id);
  const history = getHistory().filter((p) => p.animeId === a.id);
  const lastSeen = history.length ? Math.max(...history.map((p) => p.episode)) : 0;
  const aired = a.episodes ?? (a.nextEp ? Math.max(0, a.nextEp.episode - 1) : 0);
  const total = Math.max(aired, watched.length ? watched[watched.length - 1] : 0, lastSeen);
  const longSynopsis = a.synopsis.length > 260;

  function onFollow() {
    const on = toggleFavorite({ id: a.id, title: a.title, cover: a.cover, color: a.color, episodes: a.episodes });
    toast(on ? "Ditambahkan ke daftar tonton" : "Dihapus dari daftar tonton", "success");
  }

  function onToggleWatched(ep: number) {
    const on = watched.includes(ep);
    setWatched(a.id, ep, !on, { title: a.title, cover: a.cover });
    toast(on ? `Tanda episode ${ep} dibatalkan` : `Episode ${ep} ditandai selesai`, "success");
  }

  return (
    <div>
      <div className="detail-hero">
        {a.banner ? <img src={a.banner} alt="" /> : null}
      </div>

      <div className="detail-head">
        <div className="detail-cover">
          {a.cover ? (
            <img src={a.cover} alt={`Sampul ${a.title}`} />
          ) : (
            <div className="poster-fallback" aria-hidden="true">
              {a.title.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div className="detail-info">
          <h1>{a.title}</h1>
          {a.titleNative && <p className="detail-native">{a.titleNative}</p>}
          <div className="meta-chips">
            {a.score !== null && <span className="meta-chip score">Skor {a.score}%</span>}
            {a.format && <span className="meta-chip">{formatLabel(a.format)}</span>}
            {a.year && <span className="meta-chip">{a.year}</span>}
            {a.status && <span className="meta-chip">{statusLabel(a.status)}</span>}
            {a.episodes !== null && <span className="meta-chip">{a.episodes} episode</span>}
            {a.duration !== null && <span className="meta-chip">{a.duration} menit</span>}
          </div>
        </div>
      </div>

      <div className="detail-actions">
        <Button variant={fav ? "secondary" : "primary"} onClick={onFollow} aria-pressed={fav}>
          {fav ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}
          {fav ? "Diikuti" : "Ikuti"}
        </Button>
        {total > 0 && (
          <Link to={`/watch/${a.id}/1`} className="btn btn-secondary btn-md">
            Mulai episode 1
          </Link>
        )}
      </div>

      {a.genres.length > 0 && (
        <div className="meta-chips" style={{ marginBottom: "var(--sp-4)" }}>
          {a.genres.map((g) => (
            <Link key={g} to={`/search?genre=${encodeURIComponent(g)}`} className="meta-chip">
              {g}
            </Link>
          ))}
        </div>
      )}

      {a.synopsis && (
        <div style={{ marginBottom: "var(--sp-5)" }}>
          <p className={`synopsis${longSynopsis && !expanded ? " clamped" : ""}`}>{a.synopsis}</p>
          {longSynopsis && (
            <button type="button" className="text-link" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
              {expanded ? "Lebih sedikit" : "Selengkapnya"}
            </button>
          )}
        </div>
      )}

      {a.studio && (
        <p className="page-sub">
          Studio: <span style={{ color: "var(--text)" }}>{a.studio}</span>
        </p>
      )}

      <section className="section" aria-label="Daftar episode">
        <div className="section-head">
          <h2>Episode</h2>
          {watched.length > 0 && (
            <span className="section-more" style={{ color: "var(--text-muted)" }}>
              {watched.length} selesai
            </span>
          )}
        </div>
        {total === 0 ? (
          <p className="page-sub">Jumlah episode belum diumumkan untuk judul ini.</p>
        ) : (
          <div className="episode-grid">
            {Array.from({ length: total }, (_, i) => i + 1).map((ep) => {
              const isW = watched.includes(ep);
              const prog = history.find((h) => h.episode === ep);
              const isP = Boolean(prog && !prog.finished && prog.position > 5);
              const pct = prog && prog.duration > 0 ? (prog.position / prog.duration) * 100 : 0;
              return (
                <div key={ep} className={`episode-cell${isW ? " watched" : ""}${isP ? " current" : ""}`}>
                  <Link to={`/watch/${a.id}/${ep}`}>
                    <span aria-hidden="true">Eps {ep}</span>
                    <span className="ep-sub" aria-hidden="true">
                      {isW ? "Selesai" : isP && prog ? fmtDuration(prog.position) : "Tonton"}
                    </span>
                    <span className="sr-only">Tonton episode {ep}</span>
                  </Link>
                  {isP && <ProgressBar value={pct} label={`Kemajuan episode ${ep}`} />}
                  <button
                    type="button"
                    className="ep-mark"
                    aria-label={isW ? `Batalkan tanda episode ${ep} selesai` : `Tandai episode ${ep} selesai`}
                    aria-pressed={isW}
                    onClick={() => onToggleWatched(ep)}
                  >
                    <Check size={16} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {a.recommendations.length > 0 && (
        <section className="section" aria-label="Rekomendasi">
          <div className="section-head">
            <h2>Kalau suka ini, coba juga</h2>
          </div>
          <div className="poster-row">
            {a.recommendations.map((r) => (
              <PosterCard key={r.id} anime={{ id: r.id, title: r.title, cover: r.cover }} variant="row" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
