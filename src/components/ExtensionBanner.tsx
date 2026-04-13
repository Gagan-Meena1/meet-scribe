"use client";
import { useState } from "react";

export function ExtensionBanner() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div style={{ padding: "14px 20px", borderRadius: 12, background: "linear-gradient(135deg, rgba(0,212,255,0.08), rgba(0,229,160,0.06))", border: "1px solid var(--accent-glow)", display: "flex", alignItems: "center", gap: 16 }}>
      <span style={{ fontSize: "1.25rem", flexShrink: 0 }}>🧩</span>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "0.875rem", color: "var(--accent)" }}>Chrome Extension Required</p>
        <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "var(--text-2)" }}>
          Install the MeetScribe Chrome extension to capture live captions from your Google Meet. Then join any meeting — the scribe activates automatically.
        </p>
      </div>
      <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
        <a href="/meetscribe-extension.zip" download className="btn-primary" style={{ padding: "8px 16px", fontSize: "0.8rem" }}>
          Download Extension
        </a>
        <button onClick={() => setDismissed(true)} className="btn-ghost" style={{ padding: "8px 12px", fontSize: "0.8rem" }}>✕</button>
      </div>
    </div>
  );
}
