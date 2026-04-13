import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sql } from "@/lib/db";
import { z } from "zod";

const createSchema = z.object({
  meetUrl: z.string().url().includes("meet.google.com"),
  title: z.string().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sessions = await sql`
    SELECT
      ms.*,
      s.overview, s.key_points, s.sentiment,
      (SELECT COUNT(*) FROM transcript_chunks tc WHERE tc.meet_session_id = ms.id) as chunk_count
    FROM meet_sessions ms
    LEFT JOIN summaries s ON s.meet_session_id = ms.id
    WHERE ms.user_id = ${session.user.id}
    ORDER BY ms.created_at DESC
    LIMIT 50
  `;

  return NextResponse.json({ sessions });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { meetUrl, title } = createSchema.parse(body);
    const meetTitle = title ?? `Meeting — ${new Date().toLocaleDateString("en-IN")}`;

    const [meetSession] = await sql`
      INSERT INTO meet_sessions (id, user_id, meet_url, title, status, created_at, updated_at)
      VALUES (uuid_generate_v4()::text, ${session.user.id}, ${meetUrl}, ${meetTitle}, 'PENDING', NOW(), NOW())
      RETURNING *
    `;

    return NextResponse.json({ session: meetSession }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.issues }, { status: 400 });
    console.error("[CREATE_SESSION]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}