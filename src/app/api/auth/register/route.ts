import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log("[REGISTER] body received:", JSON.stringify(body));

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      console.log("[REGISTER] Zod errors:", JSON.stringify(parsed.error.issues));
      return NextResponse.json(
        { error: parsed.error.issues[0].message, field: parsed.error.issues[0].path[0] },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

    const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
    if (existing.length > 0) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);
    const [user] = await sql`
      INSERT INTO users (id, name, email, password, created_at, updated_at)
      VALUES (uuid_generate_v4()::text, ${name}, ${email}, ${hashed}, NOW(), NOW())
      RETURNING id, name, email
    `;

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("[REGISTER] unexpected error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}