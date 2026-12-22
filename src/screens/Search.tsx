import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { Chip, ErrorState, EmptyState, PosterCard, Button } from "../components/ui";
import { searchAnime } from "../lib/anilist";
import { GENRES } from "../lib/format";
import { msgOf } from "../lib/msg";
import { toast } from "../lib/toast";
import type { Anime } from "../lib/types";

type Status = "loading" | "ready" | "error" | "more";

export default function SearchScreen() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const genre = params.get("genre") || "";

  const [input, setInput] = useState(q);
  const [items, setItems] = useState<Anime[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const reqRef = useRef(0);

  // Keep the field in sync when the URL changes from outside (back button, genre chip).
  useEffect(() => {
    setInput(q);
  }, [q]);

  // Debounce typing into the URL.
  useEffect(() => {
    const trimmed = input.trim();
    if (trimmed === q) return;
    const t = window.setTimeout(() => {
      const next = new URLSearchParams();
      if (trimmed) next.set("q", trimmed);
      if (genre) next.set("genre", genre);
      setParams(next, { replace: true });
    }, 350);
    return () => window.clearTimeout(t);
  }, [input, q, genre, setParams]);

  useEffect(() => {
    const id = ++reqRef.current;
    setStatus("loading");
    setItems([]);
    setHasNext(false);
    setError("");
    searchAnime({ search: q, genre, page: 1 })
      .then((r) => {
        if (id !== reqRef.current) return;
        setItems(r.items);
        setHasNext(r.hasNext);
        setPage(1);
        setStatus("ready");
      })
      .catch((e: unknown) => {
        if (id !== reqRef.current) return;
        setError(msgOf(e, "Gagal mencari. Coba lagi."));
        setStatus("error");
      });
  }, [q, genre, tick]);

  function loadMore() {
    if (status !== "ready" || !hasNext) return;
    const id = reqRef.current;
    const next = page + 1;
    setStatus("more");
    searchAnime({ search: q, genre, page: next })
      .then((r) => {
        if (id !== reqRef.current) return;
        setItems((prev) => [...prev, ...r.items.filter((x) => !prev.some((p) => p.id === x.id))]);
        setHasNext(r.hasNext);
        setPage(next);
        setStatus("ready");
      })
      .catch((e: unknown) => {
        if (id !== reqRef.current) return;
        toast(msgOf(e, "Gagal memuat halaman berikutnya."), "error");
        setStatus("ready");
      });
  }

  function pickGenre(g: string) {
    const next = new URLSearchParams();
    if (input.trim()) next.set("q", input.trim());
    if (g && g !== genre) next.set("genre", g);
    setParams(next, { replace: true });
  }

  return (
    <div>
      <h1 className="page-title">Cari</h1>
      <p className="page-sub">Ketik judul, atau pilih genre.</p>

      <div className="search-field" style={{ marginBottom: "var(--sp-2)" }}>
        <Search size={18} className="search-icon" aria-hidden="true" />
        <label htmlFor="search-input" className="sr-only">
          Cari anime
        </label>
        <input
          id="search-input"
          type="search"
          enterKeyHint="search"
          placeholder="Cari judul anime..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoComplete="off"
        />
        {input && (
          <button type="button" className="search-clear" aria-label="Hapus pencarian" onClick={() => setInput("")}>
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="chip-row" role="group" aria-label="Filter genre">
        {GENRES.map((g) => (
          <Chip key={g} pressed={genre === g} onClick={() => pickGenre(g)}>
            {g}
          </Chip>
        ))}
      </div>

      <p className="page-sub" role="status" style={{ marginTop: "var(--sp-3)" }}>
        {status === "loading"
          ? "Mencari..."
          : q
            ? `${items.length} hasil untuk "${q}"${genre ? ` di ${genre}` : ""}`
            : genre
              ? `Judul populer di ${genre}`
              : "Judul populer"}
      </p>

      {status === "loading" && (
        <div className="poster-grid" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton-card" style={{ flex: "none" }}>
              <div className="skeleton poster-art" />
              <div className="skeleton-line" />
            </div>
          ))}
        </div>
      )}

      {status === "error" && <ErrorState message={error} onRetry={() => setTick((t) => t + 1)} />}

      {status !== "loading" && status !== "error" && items.length === 0 && (
        <EmptyState
          title="Tidak ada judul yang cocok"
          body="Coba kata kunci lain, atau hapus filter genre."
          action={
            (q || genre) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setInput("");
                  setParams(new URLSearchParams(), { replace: true });
                }}
              >
                Reset pencarian
              </Button>
            )
          }
        />
      )}

      {items.length > 0 && (
        <>
          <div className="poster-grid">
            {items.map((a) => (
              <PosterCard key={a.id} anime={a} />
            ))}
          </div>
          {hasNext && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: "var(--sp-5)" }}>
              <Button variant="secondary" loading={status === "more"} onClick={loadMore}>
                Muat lebih banyak
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
