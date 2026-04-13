import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sql } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const [meetSession] = await sql`
    SELECT ms.*, s.id as summary_id, s.overview, s.key_points, s.action_items,
           s.decisions, s.sentiment, s.word_count, s.created_at as summary_created_at
    FROM meet_sessions ms
    LEFT JOIN summaries s ON s.meet_session_id = ms.id
    WHERE ms.id = ${id} AND ms.user_id = ${session.user.id}
  `;
  if (!meetSession) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const chunks = await sql`
    SELECT * FROM transcript_chunks WHERE meet_session_id = ${id} ORDER BY sequence_no ASC LIMIT 500
  `;

  const summary = meetSession.summary_id ? {
    id: meetSession.summary_id, overview: meetSession.overview,
    keyPoints: meetSession.key_points, actionItems: meetSession.action_items,
    decisions: meetSession.decisions, sentiment: meetSession.sentiment,
    wordCount: meetSession.word_count,
  } : null;

  return NextResponse.json({ session: { ...meetSession, summary, chunks } });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();

  const [existing] = await sql`SELECT id FROM meet_sessions WHERE id = ${id} AND user_id = ${session.user.id}`;
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [updated] = await sql`
    UPDATE meet_sessions SET
      status = COALESCE(${body.status ?? null}, status),
      started_at = CASE WHEN ${body.status} = 'ACTIVE' THEN NOW() ELSE started_at END,
      ended_at   = CASE WHEN ${body.status} = 'PROCESSING' THEN NOW() ELSE ended_at END,
      duration   = COALESCE(${body.duration ?? null}, duration),
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;
  return NextResponse.json({ session: updated });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await sql`DELETE FROM meet_sessions WHERE id = ${id} AND user_id = ${session.user.id}`;
  return NextResponse.json({ success: true });
}