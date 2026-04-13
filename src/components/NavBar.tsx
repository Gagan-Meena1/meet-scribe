"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { getInitials } from "@/lib/utils";

interface NavBarProps {
  user: { name?: string | null; email?: string | null; image?: string | null };
}

export function NavBar({ user }: NavBarProps) {
  return (
    <nav style={{ borderBottom: "1px solid var(--border)", background: "rgba(8,11,15,0.8)", backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 1.5rem", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Link href="/dashboard" style={{ textDecoration: "none" }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Meet<span style={{ color: "var(--accent)" }}>Scribe</span>
          </span>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {user.image ? (
              <img src={user.image} alt="" style={{ width: 32, height: 32, borderRadius: "50%", border: "1px solid var(--border-bright)" }} />
            ) : (
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--accent-dim)", border: "1px solid var(--accent-glow)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--accent)" }}>
                {getInitials(user.name || user.email || "U")}
              </div>
            )}
            <span style={{ fontSize: "0.8rem", color: "var(--text-2)", fontFamily: "var(--font-display)" }}>{user.name || user.email}</span>
          </div>
          <button onClick={() => signOut({ callbackUrl: "/" })} className="btn-ghost" style={{ padding: "6px 14px", fontSize: "0.8rem" }}>
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
