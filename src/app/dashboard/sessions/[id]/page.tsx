import { auth } from "@/lib/auth";
import { sql, MeetSession, Summary, TranscriptChunk } from "@/lib/db";
import { notFound } from "next/navigation";
import { SessionDetail } from "@/components/SessionDetail";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();

  const [meetSession] = await sql<MeetSession[]>`
    SELECT * FROM meet_sessions 
    WHERE id = ${id} AND user_id = ${session!.user!.id!}
    LIMIT 1
  `;

  if (!meetSession) notFound();

  const [summary] = await sql<Summary[]>`
    SELECT * FROM summaries WHERE meet_session_id = ${id} LIMIT 1
  `;

  const chunks = await sql<TranscriptChunk[]>`
    SELECT * FROM transcript_chunks 
    WHERE meet_session_id = ${id}
    ORDER BY sequence_no ASC
    LIMIT 200
  `;

  return <SessionDetail session={{ ...meetSession, summary: summary ?? null, chunks }} />;
}