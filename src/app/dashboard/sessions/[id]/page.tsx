import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { SessionDetail } from "@/components/SessionDetail";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();

  const meetSession = await prisma.meetSession.findFirst({
    where: { id, userId: session!.user!.id! },
    include: {
      summary: true,
      chunks: { orderBy: { sequenceNo: "asc" }, take: 200 },
    },
  });

  if (!meetSession) notFound();

  return <SessionDetail session={meetSession as any} />;
}