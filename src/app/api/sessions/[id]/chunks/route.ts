import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sql } from "@/lib/db";
import { z } from "zod";

const chunkSchema = z.object({
  content: z.string().min(1),
  speaker: z.string().optional(),
  sequenceNo: z.number().int().nonnegative(),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const [meetSession] = await sql`
    SELECT id, status FROM meet_sessions WHERE id = ${id} AND user_id = ${session.user.id}
  `;
  if (!meetSession) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (meetSession.status === "COMPLETED" || meetSession.status === "FAILED") {
    return NextResponse.json({ error: "Session already ended" }, { status: 400 });
  }

  const body = await req.json();
  const { content, speaker, sequenceNo } = chunkSchema.parse(body);

  if (meetSession.status === "PENDING") {
    await sql`UPDATE meet_sessions SET status='ACTIVE', started_at=NOW(), updated_at=NOW() WHERE id=${id}`;
  }

  const [chunk] = await sql`
    INSERT INTO transcript_chunks (id, meet_session_id, content, speaker, sequence_no, timestamp)
    VALUES (uuid_generate_v4()::text, ${id}, ${content}, ${speaker ?? null}, ${sequenceNo}, NOW())
    RETURNING *
  `;
  return NextResponse.json({ chunk }, { status: 201 });
}

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const chunks = await sql`
    SELECT tc.* FROM transcript_chunks tc
    JOIN meet_sessions ms ON ms.id = tc.meet_session_id
    WHERE tc.meet_session_id = ${id} AND ms.user_id = ${session.user.id}
    ORDER BY tc.sequence_no ASC
  `;
  return NextResponse.json({ chunks });
}