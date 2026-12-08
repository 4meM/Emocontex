import { NextResponse } from "next/server";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/lib/auth";
import { serializeFeedback } from "@/app/lib/serializers";

export async function GET() {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const where = user.role === "professional" ? {} : { userId: user.id };
  const entries = await prisma.feedback.findMany({
    where,
    orderBy: { date: "asc" },
  });

  return NextResponse.json({ feedback: entries.map(serializeFeedback) });
}

export async function POST(request: Request) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const screen = typeof body.screen === "string" && body.screen.trim() ? body.screen.trim() : "Resumen";
    const observation = typeof body.observation === "string" ? body.observation.trim() : "";
    const suggestion = typeof body.suggestion === "string" ? body.suggestion.trim() : "";

    if (!observation) {
      return NextResponse.json({ error: "Describe qué ocurrió antes de guardar." }, { status: 400 });
    }

    const entry = await prisma.feedback.create({
      data: {
        screen: screen.slice(0, 80),
        observation: observation.slice(0, 1200),
        suggestion: suggestion.slice(0, 1200),
        userId: user.id,
      },
    });

    return NextResponse.json({ entry: serializeFeedback(entry) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el comentario." }, { status: 500 });
  }
}
