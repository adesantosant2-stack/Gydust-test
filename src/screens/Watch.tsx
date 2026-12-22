import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { Button, ErrorState, Sheet } from "../components/ui";
import { getAnime } from "../lib/anilist";
import {
  addSource,
  getFavorites,
  getProgress,
  getSettings,
  getWatchedEpisodes,
  isOffline,
  removeSource,
  saveProgress,
  setWatched,
  sourcesFor,
  toggleOffline,
  useStoreVersion,
} from "../lib/store";
import { fmtDuration, formatLabel, statusLabel } from "../lib/format";
import { PAGE_URL_MESSAGE, classifyVideoUrl, isPageVideoUrl } from "../lib/source";
import { msgOf } from "../lib/msg";
import { toast } from "../lib/toast";
import type { Anime } from "../lib/types";

type Current = { url: string; label: string; kind: "url" | "file" };

function SourceForm({
  animeId,
  episode,
  onDone,
}: {
  animeId: number;
  episode: number;
  onDone: (src: Current) => void;
}) {
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = url.trim();
    let err = "";
    if (!clean) err = "Tautan video wajib diisi.";
    else if (!/^https?:\/\/\S+$/i.test(clean)) err = "Tautan harus mulai dengan http:// atau https:// dan tanpa spasi.";
    else if (classifyVideoUrl(clean) === "page") err = "Tautan ini halaman web, bukan tautan video. Pakai tautan .m3u8 atau .mp4.";
    if (err) {
      setError(err);
      return;
    }
    const row = addSource(animeId, episode, clean, label || "Sumber utama");
    toast("Sumber ditambahkan", "success");
    onDone({ url: row.url, label: row.label, kind: "url" });
  }

  function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const obj = URL.createObjectURL(f);
    toast("File dipilih untuk sesi ini", "info");
    onDone({ url: obj, label: `${f.name} (sesi ini)`, kind: "file" });
    e.target.value = "";
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="source-url">Tautan video</label>
        <input
          id="source-url"
          type="url"
          inputMode="url"
          placeholder="https://contoh.site/episode1.m3u8"
          value={url}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "source-url-error" : "source-url-hint"}
          onChange={(e) => {
            setUrl(e.target.value);
            if (error) setError("");
          }}
        />
        {error ? (
          <p className="error-text" id="source-url-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="hint" id="source-url-hint">
            Tautan video langsung (.m3u8, .mp4, atau .webm), bukan alamat halaman episode. Pakai sumber yang kamu punya hak untuk tonton.
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor="source-label">Nama sumber (opsional)</label>
        <input
          id="source-label"
          type="text"
          placeholder="Sumber utama"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--sp-2)" }}>
        <Button type="submit" block>
          Simpan sumber
        </Button>
        <Button variant="secondary" block onClick={() => fileRef.current?.click()}>
          Pilih file dari perangkat
        </Button>
        <input ref={fileRef} type="file" accept="video/*" className="sr-only" aria-label="Pilih file video dari perangkat" onChange={pickFile} />
        <p className="hint">File perangkat hanya bisa diputar selama sesi ini.</p>
      </div>
    </form>
  );
}

export default function WatchScreen() {
  const { id, ep } = useParams();
  const animeId = Number(id);
  const episode = Number(ep);
  const navigate = useNavigate();
  useStoreVersion();

  const [anime, setAnime] = useState<Anime | null>(null);
  const [catalogErr, setCatalogErr] = useState("");
  const [animeTick, setAnimeTick] = useState(0);
  const [current, setCurrent] = useState<Current | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [videoErr, setVideoErr] = useState("");
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const [savedPos, setSavedPos] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<{ destroy: () => void } | null>(null);
  const lastSaveRef = useRef(0);
  const lastKnownRef = useRef<{ t: number; d: number } | null>(null);

  const sources = sourcesFor(animeId, episode);

  // Catalog data is nice to have; the player must still work offline.
  useEffect(() => {
    let cancelled = false;
    setCatalogErr("");
    getAnime(animeId)
      .then((a) => {
        if (!cancelled) setAnime(a);
      })
      .catch((e: unknown) => {
        if (!cancelled) setCatalogErr(msgOf(e, "Info anime tidak bisa dimuat."));
      });
    return () => {
      cancelled = true;
    };
  }, [animeId, animeTick]);

  // New episode or anime: reset the session state.
  useEffect(() => {
    setCurrent(null);
    setVideoErr("");
    setResumeAt(null);
    setSavedPos(0);
    lastSaveRef.current = 0;
    lastKnownRef.current = null;
  }, [animeId, episode]);

  // Keep the selected source in step with the stored list.
  const sourceKey = sources.map((s) => s.url).join("|");
  useEffect(() => {
    const list = sourcesFor(animeId, episode);
    setCurrent((prev) => {
      if (prev && (prev.kind === "file" || list.some((s) => s.url === prev.url && s.kind === "url"))) return prev;
      const first = list.find((s) => s.kind === "url");
      return first ? { url: first.url, label: first.label, kind: "url" } : null;
    });
  }, [animeId, episode, sourceKey]);

  // Release object URLs made from local files.
  useEffect(() => {
    return () => {
      if (current?.kind === "file") URL.revokeObjectURL(current.url);
    };
  }, [current]);

  // Attach the video source (native MP4/WebM, native HLS, or hls.js).
  useEffect(() => {
    const video = videoRef.current;
    setVideoErr("");
    setResumeAt(null);
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (!video || !current) return;
    const url = current.url;
    let cancelled = false;
    if (current.kind === "url" && classifyVideoUrl(url) === "page") {
      setVideoErr(PAGE_URL_MESSAGE);
      return;
    }
    const isHls = /\.m3u8(\?|#|$)/i.test(url);

    if (current.kind === "file" || !isHls || video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = url;
      video.load();
    } else {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled) return;
          const v = videoRef.current;
          if (!v) return;
          if (Hls.isSupported()) {
            const hls = new Hls({ maxBufferLength: 30 });
            hlsRef.current = hls;
            hls.loadSource(url);
            hls.attachMedia(v);
            hls.on(Hls.Events.ERROR, (_evt: unknown, data: { fatal?: boolean }) => {
              if (data && data.fatal) setVideoErr("Aliran HLS gagal dimuat. Coba sumber lain atau periksa tautan.");
            });
          } else {
            v.src = url;
          }
        })
        .catch(() => setVideoErr("Pemutar HLS tidak bisa dimuat."));
    }
    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [current, attempt]);

  const fav = getFavorites().find((f) => f.animeId === animeId);
  const progressRow = getProgress(animeId, episode);
  const title = anime?.title || fav?.title || progressRow?.title || `Anime #${animeId}`;
  const cover = anime?.cover || fav?.cover || progressRow?.cover || "";
  const watched = getWatchedEpisodes(animeId);
  const watchedNow = watched.includes(episode);
  const offlineNow = isOffline(animeId, episode);

  const latest = anime
    ? anime.nextEp
      ? Math.max(0, anime.nextEp.episode - 1)
      : anime.episodes ?? 0
    : Math.max(episode, savedPos > 0 ? episode : 0);
  const hasNext = episode < latest;
  const total = Math.max(latest, watched.length ? watched[watched.length - 1] : 0, episode);

  const flush = useCallback(
    (force = false) => {
      const v = videoRef.current;
      if (v && isFinite(v.duration) && v.duration > 0 && isFinite(v.currentTime)) {
        lastKnownRef.current = { t: v.currentTime, d: v.duration };
      }
      const known = lastKnownRef.current;
      if (!known || !isFinite(known.d) || known.d <= 0) return;
      const now = Date.now();
      if (!force && now - lastSaveRef.current < 4000) return;
      lastSaveRef.current = now;
      saveProgress(animeId, episode, known.t, known.d, { title, cover });
      setSavedPos(known.t);
    },
    [animeId, episode, title, cover],
  );

  // Save on pause and when the app goes to the background or closes.
  useEffect(() => {
    const onHide = () => flush(true);
    const onVis = () => {
      if (document.visibilityState === "hidden") flush(true);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onHide);
      flush(true);
    };
  }, [flush]);

  function onLoadedMetadata() {
    const v = videoRef.current;
    if (!v) return;
    const saved = getProgress(animeId, episode);
    const dur = isFinite(v.duration) && v.duration > 0 ? v.duration : saved?.duration || 0;
    if (saved && !saved.finished && saved.position > 5 && dur > 0 && saved.position < dur - 5) {
      v.currentTime = saved.position;
      setResumeAt(saved.position);
    }
  }

  function onTimeUpdate() {
    flush();
  }

  function onPause() {
    flush(true);
  }

  function onEnded() {
    const v = videoRef.current;
    const d = v && isFinite(v.duration) ? v.duration : 0;
    if (d > 0) {
      saveProgress(animeId, episode, d, d, { title, cover });
      setSavedPos(d);
    }
    toast("Episode selesai", "success");
    if (getSettings().autoplayNext && hasNext) {
      navigate(`/watch/${animeId}/${episode + 1}`);
    }
  }

  function toggleWatched() {
    setWatched(animeId, episode, !watchedNow, { title, cover });
    toast(watchedNow ? "Tanda selesai dibatalkan" : "Episode ditandai selesai", "success");
  }

  function onToggleOffline() {
    const now = toggleOffline(animeId, episode, { title, cover });
    toast(now ? "Disimpan ke rak offline" : "Dihapus dari rak offline", "success");
  }

  return (
    <div className="watch-wrap">
      <div className="watch-player">
        {current ? (
          <video
            key={`${current.url}-${attempt}`}
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={onLoadedMetadata}
            onTimeUpdate={onTimeUpdate}
            onPause={onPause}
            onEnded={onEnded}
            onError={() =>
              setVideoErr(
                current.kind === "url" && classifyVideoUrl(current.url) === "page"
                  ? PAGE_URL_MESSAGE
                  : "Video tidak bisa diputar. Periksa tautan sumber atau coba sumber lain.",
              )
            }
          />
        ) : (
          <div className="watch-placeholder">
            <p style={{ margin: 0 }}>Belum ada sumber untuk episode ini.</p>
            <Button onClick={() => setSheetOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              Tambah sumber video
            </Button>
          </div>
        )}
      </div>

      {videoErr && current && <ErrorState message={videoErr} onRetry={() => setAttempt((a) => a + 1)} compact />}
      {resumeAt !== null && !videoErr && (
        <p className="watch-status" role="status">
          Dilanjutkan dari {fmtDuration(resumeAt)}.
        </p>
      )}

      <div className="watch-head">
        <h1>{title}</h1>
        <span className="watch-sub">
          Episode {episode}
          {total > 0 ? ` dari ${total}` : ""}
          {current ? ` · ${current.label}` : ""}
        </span>
      </div>

      <div className="watch-controls">
        <Button variant="secondary" size="sm" disabled={episode <= 1} onClick={() => navigate(`/watch/${animeId}/${episode - 1}`)}>
          <ChevronLeft size={16} aria-hidden="true" />
          Sebelumnya
        </Button>
        <Button variant="secondary" size="sm" disabled={!hasNext} onClick={() => navigate(`/watch/${animeId}/${episode + 1}`)}>
          Berikutnya
          <ChevronRight size={16} aria-hidden="true" />
        </Button>
        <Button variant={watchedNow ? "secondary" : "primary"} size="sm" onClick={toggleWatched}>
          {watchedNow ? "Batalkan selesai" : "Tandai selesai"}
        </Button>
        <Button variant="secondary" size="sm" onClick={onToggleOffline} aria-pressed={offlineNow}>
          {offlineNow ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
          {offlineNow ? "Hapus dari offline" : "Simpan offline"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setSheetOpen(true)}>
          <Plus size={16} aria-hidden="true" />
          Sumber
        </Button>
      </div>

      <div className="watch-facts">
        <div className="fact">
          <span className="fact-label">Kemajuan</span>
          <span className="fact-value">{watchedNow ? "Selesai" : fmtDuration(savedPos)}</span>
        </div>
        <div className="fact">
          <span className="fact-label">Katalog</span>
          <span className="fact-value">{anime ? `${formatLabel(anime.format)} · ${statusLabel(anime.status)}` : "Tidak tersedia"}</span>
        </div>
        <div className="fact">
          <span className="fact-label">Sumber tersimpan</span>
          <span className="fact-value">{sources.length}</span>
        </div>
      </div>

      {catalogErr && <ErrorState message={catalogErr} onRetry={() => setAnimeTick((t) => t + 1)} compact />}

      <section aria-label="Sumber episode">
        <div className="section-head">
          <h2>Sumber episode {episode}</h2>
        </div>
        {sources.length === 0 ? (
          <p className="watch-status">Belum ada sumber tersimpan untuk episode ini.</p>
        ) : (
          <ul className="source-list">
            {sources.map((s) => (
              <li key={s.url} className={`source-item${current?.url === s.url ? " active" : ""}`}>
                <button
                  type="button"
                  className="source-pick"
                  aria-pressed={current?.url === s.url}
                  onClick={() => setCurrent({ url: s.url, label: s.label, kind: "url" })}
                >
                  <span className="source-label">{s.label}</span>
                  <span className="source-url">{s.url}</span>
                  {isPageVideoUrl(s.url) && <span className="source-url">Halaman web, bukan tautan video. Ganti dengan tautan .m3u8 atau .mp4.</span>}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Hapus sumber ${s.label}`}
                  onClick={() => {
                    removeSource(animeId, episode, s.url);
                    toast("Sumber dihapus", "info");
                  }}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link to={`/anime/${animeId}`} className="text-link" style={{ alignSelf: "flex-start" }}>
        Kembali ke detail anime
      </Link>

      <Sheet open={sheetOpen} title={`Sumber episode ${episode}`} onClose={() => setSheetOpen(false)}>
        <SourceForm
          key={`${animeId}-${episode}-${sheetOpen ? "open" : "closed"}`}
          animeId={animeId}
          episode={episode}
          onDone={(src) => {
            setCurrent(src);
            setSheetOpen(false);
          }}
        />
      </Sheet>
    </div>
  );
}
