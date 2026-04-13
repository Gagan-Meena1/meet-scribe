/**
 * Database client using `postgres` (pg) driver
 * Compatible with Supabase connection pooling
 * 
 * After cloning: set DATABASE_URL in .env.local
 * Run SQL from prisma/schema.sql to create tables
 */
import postgres from "postgres";

const globalForDb = globalThis as unknown as { sql: ReturnType<typeof postgres> | undefined };

export const sql = globalForDb.sql ?? postgres(process.env.DATABASE_URL!, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;

// ─── Type-safe query helpers ──────────────────────────────────────────────────

export interface User {
  id: string; name: string | null; email: string;
  image: string | null; password: string | null;
  created_at: Date; updated_at: Date;
}

export interface MeetSession {
  id: string; user_id: string; meet_url: string; title: string;
  status: "PENDING" | "ACTIVE" | "PROCESSING" | "COMPLETED" | "FAILED";
  started_at: Date | null; ended_at: Date | null;
  created_at: Date; updated_at: Date;
  transcript_s3_key: string | null; audio_s3_key: string | null;
  duration: number | null;
}

export interface TranscriptChunk {
  id: string; meet_session_id: string; content: string;
  speaker: string | null; timestamp: Date; sequence_no: number;
}

export interface Summary {
  id: string; meet_session_id: string; overview: string;
  key_points: string[]; action_items: ActionItem[];
  decisions: string[]; sentiment: string | null;
  word_count: number | null; created_at: Date;
}

export interface ActionItem {
  task: string; owner: string | null; deadline: string | null;
}