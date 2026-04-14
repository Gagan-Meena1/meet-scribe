import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sql } from "@/lib/db";
import { generateMeetingSummary } from "@/lib/gemini";
import { uploadToS3, buildS3Key } from "@/lib/s3";


const EXTENSION_ORIGIN = "chrome-extension://"; // wildcard handled below

function getCorsHeaders(req: NextRequest) {
  const origin = req.headers.get("origin") ?? "";
  const allowed =
    origin.startsWith("chrome-extension://") ||
    origin === "https://meet.google.com" ||
    origin === "https://meetscribe.vercel.app";

  return {
    "Access-Control-Allow-Origin": allowed ? origin : "https://meetscribe.vercel.app",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-extension-secret",
    // ✅ No credentials header — extensions don't need it
  };
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
}


type Params = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const [meetSession] = await sql`
    SELECT id, user_id FROM meet_sessions WHERE id = ${id} AND user_id = ${session.user.id}
  `;
  if (!meetSession) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const chunks = await sql`
    SELECT content, speaker, sequence_no FROM transcript_chunks
    WHERE meet_session_id = ${id} ORDER BY sequence_no ASC
  `;
  if (chunks.length === 0) {
    return NextResponse.json({ error: "No transcript data available" }, { status: 400 });
  }

  await sql`UPDATE meet_sessions SET status='PROCESSING', updated_at=NOW() WHERE id=${id}`;

  try {
    // Build full transcript
    const fullTranscript = chunks
      .map((c: any) => c.speaker ? `[${c.speaker}]: ${c.content}` : c.content)
      .join("\n");

    // Upload to S3
    const transcriptKey = buildS3Key(session.user.id, id, "transcript");
    await uploadToS3(transcriptKey, fullTranscript, "text/plain");

    // Gemini summarization
    const summaryData = await generateMeetingSummary(fullTranscript);

    // Save summary
    const [summary] = await sql`
      INSERT INTO summaries (id, meet_session_id, overview, key_points, action_items, decisions, sentiment, word_count, created_at)
      VALUES (
        uuid_generate_v4()::text, ${id},
        ${summaryData.overview},
        ${JSON.stringify(summaryData.keyPoints)},
        ${JSON.stringify(summaryData.actionItems)},
        ${JSON.stringify(summaryData.decisions)},
        ${summaryData.sentiment},
        ${summaryData.wordCount},
        NOW()
      )
      ON CONFLICT (meet_session_id) DO UPDATE SET
        overview = EXCLUDED.overview, key_points = EXCLUDED.key_points,
        action_items = EXCLUDED.action_items, decisions = EXCLUDED.decisions,
        sentiment = EXCLUDED.sentiment, word_count = EXCLUDED.word_count
      RETURNING *
    `;

    await sql`
      UPDATE meet_sessions SET
        status = 'COMPLETED', ended_at = NOW(),
        transcript_s3_key = ${transcriptKey}, updated_at = NOW()
      WHERE id = ${id}
    `;

    return NextResponse.json({ summary });
  } catch (err) {
    console.error("[SUMMARIZE]", err);
    await sql`UPDATE meet_sessions SET status='FAILED', updated_at=NOW() WHERE id=${id}`;
    return NextResponse.json({ error: "Summarization failed" }, { status: 500 });
  }
}