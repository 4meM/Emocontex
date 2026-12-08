import { NextResponse } from "next/server";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/lib/auth";
import { serializeSession } from "@/app/lib/serializers";

export async function GET(request: Request) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const url = new URL(request.url);
  const childId = url.searchParams.get("childId");

  const sessions = await prisma.practiceSession.findMany({
    where: {
      userId: user.id,
      ...(childId ? { childId } : {}),
    },
    include: {
      activities: { orderBy: { date: "asc" } },
      child: true,
    },
    orderBy: { startedAt: "asc" },
  });

  return NextResponse.json({ sessions: sessions.map(serializeSession) });
}

export async function POST(request: Request) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const scenarioIds: unknown = body.scenarioIds;
    const childId = typeof body.childId === "string" && body.childId.trim() ? body.childId.trim() : null;

    if (
      !Array.isArray(scenarioIds) ||
      scenarioIds.length === 0 ||
      !scenarioIds.every((id) => typeof id === "string") ||
      new Set(scenarioIds).size !== scenarioIds.length
    ) {
      return NextResponse.json({ error: "Selecciona al menos una historia publicada." }, { status: 400 });
    }

    const publishedScenarios = await prisma.scenario.findMany({
      where: { id: { in: scenarioIds }, status: "published" },
      select: { id: true },
    });
    if (publishedScenarios.length !== scenarioIds.length) {
      return NextResponse.json(
        { error: "Solo se pueden incluir historias publicadas en la sesión." },
        { status: 400 }
      );
    }

    if (childId) {
      const child = await prisma.childProfile.findUnique({ where: { id: childId } });
      if (!child || child.ownerId !== user.id) {
        return NextResponse.json({ error: "El perfil seleccionado no es válido." }, { status: 400 });
      }
    }

    const created = await prisma.practiceSession.create({
      data: {
        userId: user.id,
        childId,
        scenarioIdsJson: JSON.stringify(scenarioIds),
        cursor: 0,
        phase: "introduction",
        progressStep: 0,
        progressAnswer: "",
        progressCause: "",
        skippedJson: "[]",
      },
      include: {
        activities: true,
        child: true,
      },
    });

    return NextResponse.json({ session: serializeSession(created) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo crear la sesión." }, { status: 500 });
  }
}
