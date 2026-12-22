import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { EmptyState, ErrorState } from "../components/ui";
import { useUpdates } from "../lib/updates";
import { fmtDateTime } from "../lib/format";

export default function UpdatesScreen() {
  const updates = useUpdates();

  return (
    <div>
      <h1 className="page-title">Pembaruan</h1>
      <p className="page-sub">Episode baru dari anime yang kamu ikuti.</p>

      {updates.status === "loading" && (
        <div className="list" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 80 }} />
          ))}
          <span className="sr-only" role="status">
            Memuat pembaruan
          </span>
        </div>
      )}

      {updates.status === "error" && <ErrorState message={updates.error || "Gagal memuat pembaruan."} onRetry={updates.retry} />}

      {updates.status === "ready" && updates.items.length === 0 && (
        <EmptyState
          icon={<Bell size={26} />}
          title="Belum ada yang diikuti"
          body="Buka anime lalu tekan Ikuti. Episode barunya akan muncul di sini."
          action={
            <Link to="/search" className="btn btn-primary btn-md">
              Cari anime
            </Link>
          }
        />
      )}

      {updates.status === "ready" && updates.items.length > 0 && (
        <div className="list">
          {updates.items.map((it) => (
            <Link key={it.animeId} to={`/anime/${it.animeId}`} className="list-row">
              <span className="list-thumb">{it.cover ? <img src={it.cover} alt="" loading="lazy" /> : null}</span>
              <span className="list-body">
                <span className="list-title">{it.title}</span>
                <span className="list-meta">
                  {it.hasNew
                    ? `Episode ${it.latestAired} sudah tayang`
                    : it.nextEp
                      ? `Episode ${it.nextEp.episode} tayang ${fmtDateTime(it.nextEp.airingAt * 1000)}`
                      : `Sudah ditonton sampai episode ${it.maxWatched}`}
                </span>
              </span>
              {it.hasNew && (
                <span className="meta-chip score" aria-hidden="true">
                  Baru
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
