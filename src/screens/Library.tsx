import { Link, useSearchParams } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { EmptyState, PosterCard, ProgressBar } from "../components/ui";
import { getFavorites, getHistory, removeProgress, toggleFavorite, useStoreVersion } from "../lib/store";
import { fmtDuration } from "../lib/format";
import { toast } from "../lib/toast";

export default function LibraryScreen() {
  useStoreVersion();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "watchlist" ? "watchlist" : "history";
  const history = getHistory();
  const favorites = getFavorites();

  function setTab(t: string) {
    const next = new URLSearchParams();
    if (t !== "history") next.set("tab", t);
    setParams(next, { replace: true });
  }

  return (
    <div>
      <h1 className="page-title">Saya</h1>
      <p className="page-sub">Riwayat tontonan dan daftar tontonmu tersimpan di perangkat ini.</p>

      <div className="tabs" role="tablist" aria-label="Isi pustaka">
        <button type="button" role="tab" id="tab-history" className="tab" aria-selected={tab === "history"} aria-controls="panel-history" onClick={() => setTab("history")}>
          Riwayat
        </button>
        <button type="button" role="tab" id="tab-watchlist" className="tab" aria-selected={tab === "watchlist"} aria-controls="panel-watchlist" onClick={() => setTab("watchlist")}>
          Daftar tonton{favorites.length > 0 ? ` (${favorites.length})` : ""}
        </button>
      </div>

      {tab === "history" ? (
        <div role="tabpanel" id="panel-history" aria-labelledby="tab-history">
          {history.length === 0 ? (
            <EmptyState
              title="Belum ada riwayat"
              body="Episode yang kamu buka akan tercatat di sini, lengkap dengan posisi terakhir."
              action={
                <Link to="/search" className="btn btn-primary btn-md">
                  Cari anime
                </Link>
              }
            />
          ) : (
            <div className="list">
              {history.map((p) => (
                <div key={`${p.animeId}-${p.episode}`} className="list-row">
                  <Link to={`/watch/${p.animeId}/${p.episode}`} className="list-link">
                    <span className="sr-only">{p.finished ? "Tonton ulang" : "Lanjutkan"}</span>
                    <span className="list-thumb">
                      {p.cover ? <img src={p.cover} alt="" loading="lazy" /> : null}
                    </span>
                    <span className="list-body">
                      <span className="list-title">{p.title}</span>
                      <span className="list-meta">
                        Episode {p.episode} ·{" "}
                        {p.finished ? "Selesai" : `${fmtDuration(p.position)} dari ${fmtDuration(p.duration)}`}
                      </span>
                      <ProgressBar
                        value={p.finished ? 100 : p.duration > 0 ? (p.position / p.duration) * 100 : 0}
                        label={`Kemajuan ${p.title} episode ${p.episode}`}
                      />
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Hapus riwayat ${p.title} episode ${p.episode}`}
                    onClick={() => {
                      removeProgress(p.animeId, p.episode);
                      toast("Riwayat dihapus", "info");
                    }}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div role="tabpanel" id="panel-watchlist" aria-labelledby="tab-watchlist">
          {favorites.length === 0 ? (
            <EmptyState
              title="Daftar tonton kosong"
              body="Buka anime lalu tekan Ikuti. Episode barunya akan muncul di Pembaruan."
              action={
                <Link to="/search" className="btn btn-primary btn-md">
                  Cari anime
                </Link>
              }
            />
          ) : (
            <div className="poster-grid">
              {favorites.map((f) => (
                <div key={f.animeId} className="fav-item">
                  <PosterCard anime={{ id: f.animeId, title: f.title, cover: f.cover }} />
                  <button
                    type="button"
                    className="text-link"
                    style={{ alignSelf: "flex-start" }}
                    aria-label={`Hapus ${f.title} dari daftar`}
                    onClick={() => {
                      toggleFavorite({ id: f.animeId, title: f.title, cover: f.cover, color: f.color, episodes: f.episodes });
                      toast("Dihapus dari daftar tonton", "info");
                    }}
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
