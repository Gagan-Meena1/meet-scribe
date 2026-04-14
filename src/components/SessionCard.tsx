"use client";
import Link from "next/link";
import { formatRelativeTime, formatDuration } from "@/lib/utils";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  PENDING:    { label: "Pending",    color: "var(--text-3)",  bg: "var(--bg-2)",       dot: "var(--text-3)" },
  ACTIVE:     { label: "Live",       color: "var(--red)",     bg: "var(--red-dim)",    dot: "var(--red)" },
  PROCESSING: { label: "Processing", color: "var(--amber)",   bg: "var(--amber-dim)",  dot: "var(--amber)" },
  COMPLETED:  { label: "Done",       color: "var(--green)",   bg: "var(--green-dim)",  dot: "var(--green)" },
  FAILED:     { label: "Failed",     color: "var(--red)",     bg: "var(--red-dim)",    dot: "var(--red)" },
};

const SENTIMENT_EMOJI: Record<string, string> = {
  positive: "😊", neutral: "😐", negative: "😟",
};

export function SessionCard({ session, index }: { session: any; index: number }) {
  const cfg = STATUS_CONFIG[session.status] ?? STATUS_CONFIG.PENDING;

  return (
    <Link href={`/dashboard/sessions/${session.id}`} style={{ textDecoration: "none" }}>
      <div className="card" style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: 20, cursor: "pointer", animationDelay: `${index * 0.05}s` }} className="card animate-fade-up">
        {/* Status indicator */}
        <div style={{ position: "relative", flexShrink: 0 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: cfg.dot }} />
          {session.status === "ACTIVE" && (
            <div style={{ position: "absolute", inset: -3, borderRadius: "50%", border: `1px solid ${cfg.dot}`, animation: "ping 1.5s ease-out infinite", opacity: 0.6 }} />
          )}
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "0.95rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {session.title}
            </span>
            {session.summary?.sentiment && (
              <span style={{ fontSize: "0.875rem" }}>{SENTIMENT_EMOJI[session.summary.sentiment]}</span>
            )}
          </div>
          <div style={{ fontSize: "0.75rem", color: "var(--text-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {session.meetUrl}
          </div>
          {session.summary?.overview && (
            <div style={{ fontSize: "0.8rem", color: "var(--text-2)", marginTop: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {session.summary.overview}
            </div>
          )}
        </div>

        {/* Meta */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 999, background: cfg.bg, border: `1px solid ${cfg.color}22` }}>
            <span style={{ fontSize: "0.7rem", color: cfg.color, fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.06em" }}>{cfg.label}</span>
          </div>
          <span style={{ fontSize: "0.7rem", color: "var(--text-3)" }}>{formatRelativeTime(session.createdAt)}</span>
          {session.duration && <span style={{ fontSize: "0.7rem", color: "var(--text-3)" }}>{formatDuration(session.duration)}</span>}
          <span style={{ fontSize: "0.7rem", color: "var(--text-3)" }}>{session._count?.chunks != null && (
  <span style={{ fontSize: "0.7rem", color: "var(--text-3)" }}>{session._count.chunks} chunks</span>
)}</span>
        </div>

        <span style={{ color: "var(--text-3)", fontSize: "1rem", flexShrink: 0 }}>→</span>
      </div>
      <style>{`@keyframes ping { 0% { transform: scale(1); opacity: 0.6; } 100% { transform: scale(2.5); opacity: 0; } }`}</style>
    </Link>
  );
}
