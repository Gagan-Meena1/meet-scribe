import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        try {
          const { sql } = await import("@/lib/db");
          const bcrypt = await import("bcryptjs");
          const [user] = await sql`SELECT * FROM users WHERE email = ${credentials.email as string} LIMIT 1`;
          if (!user || !user.password) return null;
          const valid = await bcrypt.compare(credentials.password as string, user.password);
          if (!valid) return null;
          return { id: user.id, email: user.email, name: user.name, image: user.image };
        } catch { return null; }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // Auto-create user in DB on Google OAuth
      if (account?.provider === "google" && user.email) {
        try {
          const { sql } = await import("@/lib/db");
          await sql`
            INSERT INTO users (id, name, email, image, created_at, updated_at)
            VALUES (uuid_generate_v4()::text, ${user.name ?? null}, ${user.email}, ${user.image ?? null}, NOW(), NOW())
            ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, image = EXCLUDED.image, updated_at = NOW()
          `;
        } catch (e) { console.error("[AUTH signIn]", e); }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) session.user.id = token.id as string;
      return session;
    },
  },
});