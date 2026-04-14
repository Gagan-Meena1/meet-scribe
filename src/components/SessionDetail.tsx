"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime, formatDuration, formatRelativeTime } from "@/lib/utils";
import Link from "next/link";

const SENTIMENT_CONFIG = {
  positive: { emoji: "😊", label: "Positive", color: "var(--green)" },
  neutral:  { emoji: "😐", label: "Neutral",  color: "var(--amber)" },
  negative: { emoji: "😟", label: "Negative", color: "var(--red)" },
};

export function SessionDetail({ session: initial }: { session: any }) {
  const router = useRouter();
  const [session, setSession] = useState(initial);
  const [activeTab, setActiveTab] = useState<"summary" | "transcript">("summary");
  const [summarizing, setSummarizing] = useState(false);
  const [error, setError] = useState("");

  // Poll for updates when ACTIVE or PROCESSING
  useEffect(() => {
    if (!["ACTIVE", "PROCESSING", "PENDING"].includes(session.status)) return;
    const interval = setInterval(async () => {
      const res = await fetch(`/api/sessions/${session.id}`);
      if (res.ok) {
        const data = await res.json();
        setSession(data.session);
        if (data.session.status === "COMPLETED" || data.session.status === "FAILED") {
          clearInterval(interval);
        }
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [session.id, session.status]);

  const handleSummarize = useCallback(async () => {
    setSummarizing(true); setError("");
    const res = await fetch(`/api/sessions/${session.id}/summarize`, { method: "POST" });
    if (!res.ok) {
      setError("Summarization failed. Make sure there is transcript data."); setSummarizing(false); return;
    }
    const data = await res.json();
    setSession((s: any) => ({ ...s, status: "COMPLETED", summary: data.summary }));
    setSummarizing(false);
  }, [session.id]);

  const handleDelete = async () => {
    if (!confirm("Delete this session?")) return;
    await fetch(`/api/sessions/${session.id}`, { method: "DELETE" });
    router.push("/dashboard");
  };

  const s = session.summary;
  const sentiment = s?.sentiment ? SENTIMENT_CONFIG[s.sentiment as keyof typeof SENTIMENT_CONFIG] : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 900 }} className="animate-fade-up">
      {/* Back */}
      <Link href="/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text-2)", textDecoration: "none", fontSize: "0.875rem", fontFamily: "var(--font-display)" }}>
        ← Back to Dashboard
      </Link>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: "1.75rem", fontWeight: 700, margin: "0 0 8px", letterSpacing: "-0.02em" }}>{session.title}</h1>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--text-3)" }}>Created {formatRelativeTime(session.createdAt)}</span>
            {session.duration && <span style={{ fontSize: "0.78rem", color: "var(--text-3)" }}>Duration: {formatDuration(session.duration)}</span>}
            <a href={session.meetUrl} target="_blank" rel="noreferrer" style={{ fontSize: "0.78rem", color: "var(--accent)", textDecoration: "none" }}>
              Open Meet ↗
            </a>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <StatusBadge status={session.status} />
          {session.status === "ACTIVE" && (
            <button onClick={handleSummarize} disabled={summarizing} className="btn-primary" style={{ fontSize: "0.8rem", padding: "8px 16px" }}>
              {summarizing ? "Generating…" : "⚡ Generate Summary Now"}
            </button>
          )}
          {session.status === "PENDING" && session.chunks?.length > 0 && (
            <button onClick={handleSummarize} disabled={summarizing} className="btn-primary" style={{ fontSize: "0.8rem", padding: "8px 16px" }}>
              {summarizing ? "Generating…" : "⚡ Generate Summary"}
            </button>
          )}
          <button onClick={handleDelete} className="btn-ghost" style={{ fontSize: "0.8rem", padding: "8px 12px", color: "var(--red)", borderColor: "var(--red-dim)" }}>
            Delete
          </button>
        </div>
      </div>

      {error && <div style={{ padding: "12px 16px", borderRadius: 10, background: "var(--red-dim)", border: "1px solid var(--red)", color: "var(--red)", fontSize: "0.875rem" }}>{error}</div>}

      {/* Live status */}
      {session.status === "ACTIVE" && (
        <div style={{ padding: "16px 20px", borderRadius: 12, background: "var(--red-dim)", border: "1px solid var(--red)", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--red)", flexShrink: 0, animation: "pulse 1.5s ease infinite" }} />
          <div>
            <p style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--red)", fontSize: "0.875rem" }}>Session Active — Capturing Captions</p>
            <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "var(--text-2)" }}>{session.chunks?.length ?? 0} chunks captured. Click "Generate Summary Now" when the meeting ends.</p>
          </div>
        </div>
      )}

      {session.status === "PROCESSING" && (
        <div style={{ padding: "16px 20px", borderRadius: 12, background: "var(--amber-dim)", border: "1px solid var(--amber)", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: "1.25rem" }}>⚡</span>
          <p style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--amber)", fontSize: "0.875rem" }}>Gemini is generating your summary…</p>
        </div>
      )}

      {/* Tabs */}
      {s && (
        <div>
          <div style={{ display: "flex", gap: 4, marginBottom: 24, borderBottom: "1px solid var(--border)", paddingBottom: 0 }}>
            {(["summary", "transcript"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: "10px 20px", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "0.875rem", color: activeTab === tab ? "var(--accent)" : "var(--text-3)", borderBottom: activeTab === tab ? "2px solid var(--accent)" : "2px solid transparent", marginBottom: -1, transition: "all 0.2s", textTransform: "capitalize" }}>
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "summary" && <SummaryView summary={s} sentiment={sentiment} />}
          {activeTab === "transcript" && <TranscriptView chunks={session.chunks} />}
        </div>
      )}

      {!s && session.status === "COMPLETED" && (
        <div className="card" style={{ padding: 48, textAlign: "center" }}>
          <p style={{ color: "var(--text-2)" }}>Summary was not generated for this session.</p>
        </div>
      )}

      {!s && session.status === "PENDING" && session.chunks?.length === 0 && (
        <div className="card" style={{ padding: 48, textAlign: "center" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🧩</div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 600, marginBottom: 8 }}>Waiting for the Chrome extension</p>
          <p style={{ color: "var(--text-2)", fontSize: "0.875rem" }}>Install the extension, join the Meet link, and captions will start flowing here automatically.</p>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.4} }`}</style>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; color: string; bg: string }> = {
    PENDING:    { label: "Pending",    color: "var(--text-3)",  bg: "var(--bg-2)" },
    ACTIVE:     { label: "Live",       color: "var(--red)",     bg: "var(--red-dim)" },
    PROCESSING: { label: "Processing", color: "var(--amber)",   bg: "var(--amber-dim)" },
    COMPLETED:  { label: "Completed",  color: "var(--green)",   bg: "var(--green-dim)" },
    FAILED:     { label: "Failed",     color: "var(--red)",     bg: "var(--red-dim)" },
  };
  const c = cfg[status] ?? cfg.PENDING;
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 999, background: c.bg, border: `1px solid ${c.color}33` }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.color, flexShrink: 0 }} />
      <span style={{ fontSize: "0.78rem", color: c.color, fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.04em" }}>{c.label}</span>
    </div>
  );
}
function toArray(val: any): any[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
}

function SummaryView({ summary, sentiment }: { summary: any; sentiment: any }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Overview */}
      <div className="card" style={{ padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.875rem", margin: 0, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-3)" }}>Overview</h3>
          {sentiment && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 999, background: "var(--bg-2)", border: "1px solid var(--border)" }}>
              <span>{sentiment.emoji}</span>
              <span style={{ fontSize: "0.75rem", color: sentiment.color, fontFamily: "var(--font-display)", fontWeight: 600 }}>{sentiment.label}</span>
            </div>
          )}
        </div>
        <p style={{ margin: 0, lineHeight: 1.7, color: "var(--text-2)", fontSize: "0.95rem", fontFamily: "var(--font-serif)", fontStyle: "italic" }}>{summary.overview}</p>
        {summary.wordCount && <p style={{ margin: "12px 0 0", fontSize: "0.75rem", color: "var(--text-3)" }}>{summary.wordCount.toLocaleString()} words transcribed</p>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Key Points */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.875rem", margin: "0 0 16px", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-3)" }}>🔑 Key Points</h3>
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
{toArray(summary.keyPoints ?? summary.key_points).map((pt, i) => (
                <li key={i} style={{ display: "flex", gap: 10, fontSize: "0.875rem", color: "var(--text-2)" }}>
                <span style={{ color: "var(--accent)", fontFamily: "var(--font-display)", fontWeight: 700, flexShrink: 0, fontSize: "0.75rem", marginTop: 2 }}>0{i+1}</span>
                <span style={{ lineHeight: 1.5 }}>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Decisions */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.875rem", margin: "0 0 16px", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-3)" }}>✅ Decisions</h3>
{toArray(summary.decisions).length > 0 ? (
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
    {toArray(summary.decisions).map((d, i) => (
                <li key={i} style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.5, paddingLeft: 12, borderLeft: "2px solid var(--green)" }}>{d}</li>
              ))}
            </ul>
          ) : <p style={{ color: "var(--text-3)", fontSize: "0.875rem", margin: 0 }}>No decisions recorded.</p>}
        </div>
      </div>

      {/* Action Items */}
{toArray(summary.actionItems ?? summary.action_items).length > 0 && (
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.875rem", margin: "0 0 16px", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-3)" }}>📋 Action Items</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
  {toArray(summary.actionItems ?? summary.action_items).map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 16px", borderRadius: 10, background: "var(--bg-2)", border: "1px solid var(--border)" }}>
                <span style={{ fontSize: "0.7rem", color: "var(--accent)", fontFamily: "var(--font-display)", fontWeight: 700, marginTop: 2, flexShrink: 0 }}>#{i+1}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text)" }}>{item.task}</p>
                  <div style={{ display: "flex", gap: 16, marginTop: 6 }}>
                    {item.owner && <span style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>👤 {item.owner}</span>}
                    {item.deadline && <span style={{ fontSize: "0.75rem", color: "var(--amber)" }}>📅 {item.deadline}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TranscriptView({ chunks }: { chunks: any[] }) {
  if (!chunks || chunks.length === 0) {
    return <div className="card" style={{ padding: 48, textAlign: "center" }}><p style={{ color: "var(--text-2)" }}>No transcript data yet.</p></div>;
  }
  return (
    <div className="card" style={{ padding: 24, maxHeight: 600, overflowY: "auto" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {chunks.map((chunk) => (
          <div key={chunk.id} style={{ display: "flex", gap: 12 }}>
            {chunk.speaker && (
              <span style={{ fontSize: "0.75rem", color: "var(--accent)", fontFamily: "var(--font-display)", fontWeight: 700, flexShrink: 0, minWidth: 80, paddingTop: 2 }}>{chunk.speaker}</span>
            )}
            <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.6, flex: 1 }}>{chunk.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}