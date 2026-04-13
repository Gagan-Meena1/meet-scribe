"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { isValidMeetUrl } from "@/lib/utils";

export function NewSessionForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isValid = url.includes("meet.google.com");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) { setError("Please enter a valid Google Meet URL"); return; }
    setLoading(true); setError("");
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meetUrl: url, title: title || undefined }),
    });
    if (!res.ok) { setError("Failed to create session"); setLoading(false); return; }
    const data = await res.json();
    router.push(`/dashboard/sessions/${data.session.id}`);
  }

  return (
    <div className="card" style={{ padding: 28, background: "linear-gradient(135deg, var(--bg-1) 0%, rgba(0,212,255,0.04) 100%)", borderColor: "var(--border-bright)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--accent-dim)", border: "1px solid var(--accent-glow)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: "1rem" }}>🤖</span>
        </div>
        <div>
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1rem", margin: 0 }}>Start a New Scribe Session</h3>
          <p style={{ color: "var(--text-2)", fontSize: "0.75rem", margin: 0 }}>Paste your Meet link and install the extension to begin</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label className="label">Google Meet URL *</label>
              <div style={{ position: "relative" }}>
                <input
                  className="input-field"
                  placeholder="https://meet.google.com/abc-defg-hij"
                  value={url}
                  onChange={e => { setUrl(e.target.value); setError(""); }}
                  style={{ paddingRight: 40 }}
                />
                {url && (
                  <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", fontSize: "0.9rem" }}>
                    {isValid ? "✅" : "❌"}
                  </span>
                )}
              </div>
            </div>
            <div>
              <label className="label">Session Title (optional)</label>
              <input className="input-field" placeholder="e.g. Sprint Planning Q2" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading || !isValid} style={{ height: 48, whiteSpace: "nowrap", alignSelf: "flex-end" }}>
            {loading ? (
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 14, height: 14, border: "2px solid rgba(0,0,0,0.3)", borderTopColor: "var(--bg)", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
                Creating…
              </span>
            ) : "🎙️ Start Session"}
          </button>
        </div>
        {error && <p style={{ fontSize: "0.8rem", color: "var(--red)" }}>{error}</p>}
      </form>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
