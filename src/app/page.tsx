import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", position: "relative", overflow: "hidden" }}>
      {/* Background grid */}
      <div style={{ position: "fixed", inset: 0, backgroundImage: "linear-gradient(rgba(0,212,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.03) 1px, transparent 1px)", backgroundSize: "60px 60px", pointerEvents: "none" }} />

      {/* Hero */}
      <div style={{ textAlign: "center", maxWidth: 680, position: "relative", zIndex: 1 }} className="animate-fade-up">
        {/* Badge */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 999, background: "var(--accent-dim)", border: "1px solid var(--accent-glow)", marginBottom: 32 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", display: "inline-block" }} />
          <span style={{ fontSize: "0.7rem", color: "var(--accent)", fontFamily: "var(--font-display)", letterSpacing: "0.1em", textTransform: "uppercase" }}>AI-Powered Meeting Intelligence</span>
        </div>

        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(3rem, 8vw, 5.5rem)", fontWeight: 800, lineHeight: 1.05, margin: "0 0 24px", letterSpacing: "-0.03em" }}>
          Meet<span style={{ color: "var(--accent)" }}>Scribe</span>
        </h1>

        <p style={{ fontSize: "1.1rem", color: "var(--text-2)", lineHeight: 1.7, marginBottom: 48, fontFamily: "var(--font-body)" }}>
          Drop in a Google Meet link. Our AI scribe joins, listens, and delivers<br />
          <span style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", color: "var(--text)" }}>crystal-clear summaries, action items, and decisions</span> — instantly.
        </p>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/authPages/signup" className="btn-primary" style={{ fontSize: "1rem", padding: "14px 32px" }}>
            Get Started Free
          </Link>
          <Link href="/authPages/login" className="btn-ghost" style={{ fontSize: "1rem", padding: "14px 32px" }}>
            Sign In
          </Link>
        </div>
      </div>

      {/* Feature pills */}
      <div style={{ display: "flex", gap: 12, marginTop: 64, flexWrap: "wrap", justifyContent: "center", position: "relative", zIndex: 1 }}>
        {["Live Captions", "Gemini AI Summary", "Action Items", "AWS S3 Storage", "Speaker Detection"].map((f) => (
          <div key={f} style={{ padding: "8px 16px", borderRadius: 999, background: "var(--bg-1)", border: "1px solid var(--border)", fontSize: "0.75rem", color: "var(--text-2)", fontFamily: "var(--font-display)" }}>
            {f}
          </div>
        ))}
      </div>
    </main>
  );
}
