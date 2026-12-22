import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Chip, EmptyState, ErrorState } from "../components/ui";
import { getSchedule } from "../lib/anilist";
import { dayKey, fmtClock, fmtDayShort, startOfDay } from "../lib/format";
import { msgOf } from "../lib/msg";
import type { AiringItem } from "../lib/types";

type State = { status: "loading" | "ready" | "error"; items: AiringItem[]; error?: string };

export default function ScheduleScreen() {
  const days = useMemo(() => {
    const base = new Date(startOfDay(Date.now()));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      return d.getTime();
    });
  }, []);
  const [dayIdx, setDayIdx] = useState(0);
  const [state, setState] = useState<State>({ status: "loading", items: [] });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", items: [] });
    const from = Math.floor(days[0] / 1000);
    const to = Math.floor((days[6] + 24 * 3600 * 1000) / 1000);
    getSchedule(from, to)
      .then((items) => {
        if (!cancelled) setState({ status: "ready", items });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ status: "error", items: [], error: msgOf(e, "Gagal memuat jadwal rilis.") });
      });
    return () => {
      cancelled = true;
    };
  }, [days, tick]);

  const selectedKey = dayKey(days[dayIdx]);
  const dayItems = state.items
    .filter((it) => dayKey(it.airingAt * 1000) === selectedKey)
    .sort((a, b) => a.airingAt - b.airingAt);

  return (
    <div>
      <h1 className="page-title">Jadwal rilis</h1>
      <p className="page-sub">Waktu ditampilkan dalam zona waktu perangkatmu.</p>

      <div className="chip-row" role="group" aria-label="Pilih hari">
        {days.map((d, i) => (
          <Chip key={d} pressed={i === dayIdx} onClick={() => setDayIdx(i)}>
            {i === 0 ? "Hari ini" : i === 1 ? "Besok" : fmtDayShort(d)}
          </Chip>
        ))}
      </div>

      <div style={{ marginTop: "var(--sp-4)" }}>
        {state.status === "loading" && (
          <div className="schedule-list" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton" style={{ height: 56 }} />
            ))}
            <span className="sr-only" role="status">
              Memuat jadwal
            </span>
          </div>
        )}

        {state.status === "error" && <ErrorState message={state.error || "Gagal memuat jadwal rilis."} onRetry={() => setTick((t) => t + 1)} />}

        {state.status === "ready" && dayItems.length === 0 && (
          <EmptyState title="Tidak ada rilis di hari ini" body="Coba pilih hari lain untuk melihat jadwal episode berikutnya." />
        )}

        {state.status === "ready" && dayItems.length > 0 && (
          <div className="schedule-list">
            {dayItems.map((it) => (
              <Link key={`${it.animeId}-${it.episode}`} to={`/anime/${it.animeId}`} className="schedule-item">
                <span className="schedule-time">{fmtClock(it.airingAt * 1000)}</span>
                <span className="schedule-title">{it.title}</span>
                <span className="schedule-ep">Ep {it.episode}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
