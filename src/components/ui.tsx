import { type ButtonHTMLAttributes, type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Inbox, Loader2, X } from "lucide-react";
import { dismissToast, useToasts } from "../lib/toast";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  block?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  block = false,
  className = "",
  children,
  disabled,
  type = "button",
  ...rest
}: BtnProps) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size}${block ? " btn-block" : ""}${className ? " " + className : ""}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Loader2 className="spin" size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="chip" aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}

export function PosterCard({
  anime,
  variant = "grid",
}: {
  anime: { id: number; title: string; cover: string; score?: number | null };
  variant?: "grid" | "row";
}) {
  const [broken, setBroken] = useState(false);
  const score = typeof anime.score === "number" && anime.score > 0 ? anime.score : null;
  return (
    <Link to={`/anime/${anime.id}`} className={`poster-card poster-${variant}`}>
      <div className="poster-art">
        {anime.cover && !broken ? (
          <img src={anime.cover} alt="" loading="lazy" onError={() => setBroken(true)} />
        ) : (
          <div className="poster-fallback" aria-hidden="true">
            {anime.title.slice(0, 1).toUpperCase()}
          </div>
        )}
        {score !== null && (
          <span className="poster-score" aria-hidden="true">
            {score}%
          </span>
        )}
      </div>
      <span className="poster-title">{anime.title}</span>
    </Link>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="state-icon" aria-hidden="true">
        {icon || <Inbox size={26} />}
      </div>
      <h2 className="state-title">{title}</h2>
      <p className="state-body">{body}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  compact = false,
}: {
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}) {
  return (
    <div className={`error-state${compact ? " error-compact" : ""}`} role="alert">
      <AlertTriangle size={compact ? 18 : 26} aria-hidden="true" />
      <div>
        <p className="error-msg">{message}</p>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Coba lagi
          </Button>
        )}
      </div>
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label || "Kemajuan tonton"}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function SectionRow({
  title,
  items,
  loading,
  error,
  onRetry,
}: {
  title: string;
  items: { id: number; title: string; cover: string; score?: number | null }[];
  loading: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  return (
    <section className="section" aria-label={title} aria-busy={loading || undefined}>
      <div className="section-head">
        <h2>{title}</h2>
      </div>
      {loading ? (
        <div className="poster-row">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton-card" aria-hidden="true">
              <div className="skeleton poster-art" />
              <div className="skeleton-line" />
            </div>
          ))}
          <span className="sr-only" role="status">
            Memuat {title}
          </span>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} compact />
      ) : items.length === 0 ? null : (
        <div className="poster-row">
          {items.map((a) => (
            <PosterCard key={a.id} anime={a} variant="row" />
          ))}
        </div>
      )}
    </section>
  );
}

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet-head">
        <h2>{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}

export function ToastHost() {
  const toasts = useToasts();
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          <span>{t.message}</span>
          <button type="button" className="icon-btn" aria-label="Tutup pemberitahuan" onClick={() => dismissToast(t.id)}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
