import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NewSessionForm } from "@/components/NewSessionForm";
import { SessionCard } from "@/components/SessionCard";
import { ExtensionBanner } from "@/components/ExtensionBanner";

export default async function DashboardPage() {
  const session = await auth();
  const sessions = await prisma.meetSession.findMany({
    where: { userId: session!.user!.id! },
    include: { summary: { select: { overview: true, sentiment: true, keyPoints: true } }, _count: { select: { chunks: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const stats = {
    total: sessions.length,
    completed: sessions.filter(s => s.status === "COMPLETED").length,
    active: sessions.filter(s => s.status === "ACTIVE").length,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.75rem", fontWeight: 700, margin: 0, letterSpacing: "-0.02em" }}>
            Good {getTimeOfDay()}, {session?.user?.name?.split(" ")[0] ?? "there"} 👋
          </h2>
          <p style={{ color: "var(--text-2)", marginTop: 4, fontSize: "0.875rem" }}>Your AI meeting intelligence dashboard</p>
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: 16 }}>
          {[
            { label: "Total Sessions", value: stats.total },
            { label: "Completed", value: stats.completed },
            { label: "Live Now", value: stats.active },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: "12px 20px", textAlign: "center", minWidth: 100 }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: 700, color: s.label === "Live Now" && s.value > 0 ? "var(--red)" : "var(--text)" }}>{s.value}</div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-3)", fontFamily: "var(--font-display)", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <ExtensionBanner />
      <NewSessionForm />

      {/* Sessions list */}
      <div>
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "1rem", marginBottom: 16, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Recent Sessions
        </h3>
        {sessions.length === 0 ? (
          <div className="card" style={{ padding: "48px", textAlign: "center" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🎙️</div>
            <p style={{ color: "var(--text-2)", fontFamily: "var(--font-display)" }}>No sessions yet. Start your first meeting above!</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {sessions.map((s, i) => (
              <SessionCard key={s.id} session={s as any} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}