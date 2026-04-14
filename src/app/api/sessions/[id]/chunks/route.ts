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

function getCorsHeaders(req: NextRequest) {
  const origin = req.headers.get("origin") ?? "";
  const isAllowed =
    origin.startsWith("chrome-extension://") ||
    origin === "https://meet.google.com" ||
    origin === "http://localhost:3000" ||
    origin === "https://meetscribe.vercel.app";

  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : "https://meetscribe.vercel.app",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { status: 204, headers: getCorsHeaders(req) });
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const corsHeaders = getCorsHeaders(req);

  let userId: string | null = null;
  try {
    const session = await auth();
    userId = session?.user?.id ?? null;
  } catch {}

  const [meetSession] = userId
    ? await sql`SELECT id, status, user_id FROM meet_sessions WHERE id = ${id} AND user_id = ${userId}`
    : await sql`SELECT id, status, user_id FROM meet_sessions WHERE id = ${id}`;

  if (!meetSession) {
    return NextResponse.json({ error: "Session not found" }, { status: 404, headers: corsHeaders });
  }
  if (meetSession.status === "COMPLETED" || meetSession.status === "FAILED") {
    return NextResponse.json({ error: "Session already ended" }, { status: 400, headers: corsHeaders });
  }

  const body = await req.json();
  const parsed = chunkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400, headers: corsHeaders });
  }

  const { content, speaker, sequenceNo } = parsed.data;

  if (meetSession.status === "PENDING") {
    await sql`UPDATE meet_sessions SET status='ACTIVE', started_at=NOW(), updated_at=NOW() WHERE id=${id}`;
  }

  const [chunk] = await sql`
    INSERT INTO transcript_chunks (id, meet_session_id, content, speaker, sequence_no, timestamp)
    VALUES (uuid_generate_v4()::text, ${id}, ${content}, ${speaker ?? null}, ${sequenceNo}, NOW())
    RETURNING *
  `;

  return NextResponse.json({ chunk }, { status: 201, headers: corsHeaders });
}

export async function GET(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: getCorsHeaders(req) });
  }
  const { id } = await params;

  const chunks = await sql`
    SELECT tc.* FROM transcript_chunks tc
    JOIN meet_sessions ms ON ms.id = tc.meet_session_id
    WHERE tc.meet_session_id = ${id} AND ms.user_id = ${session.user.id}
    ORDER BY tc.sequence_no ASC
  `;
  return NextResponse.json({ chunks }, { headers: getCorsHeaders(req) });
}