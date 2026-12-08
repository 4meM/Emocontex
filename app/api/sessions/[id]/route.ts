import { NextResponse } from "next/server";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/lib/auth";
import { serializeSession } from "@/app/lib/serializers";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const { id } = await context.params;
  const session = await prisma.practiceSession.findUnique({
    where: { id },
    include: {
      activities: { orderBy: { date: "asc" } },
      child: true,
    },
  });

  if (!session || session.userId !== user.id) {
    return NextResponse.json({ error: "Sesión no encontrada." }, { status: 404 });
  }

  return NextResponse.json({ session: serializeSession(session) });
}

export async function PATCH(request: Request, context: RouteContext) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.practiceSession.findUnique({
    where: { id },
    include: { activities: true },
  });

  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ error: "Sesión no encontrada." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const cursor = typeof body.cursor === "number" ? body.cursor : existing.cursor;
    const phase = ["introduction", "activity", "handoff"].includes(body.phase) ? body.phase : existing.phase;
    const progressStep =
      body.progress && [0, 1, 2].includes(body.progress.step) ? body.progress.step : existing.progressStep;
    const progressAnswer =
      body.progress && typeof body.progress.answer === "string"
        ? body.progress.answer
        : existing.progressAnswer;
    const progressCause =
      body.progress && typeof body.progress.cause === "string"
        ? body.progress.cause
        : existing.progressCause;
    const skippedJson = Array.isArray(body.skipped) ? JSON.stringify(body.skipped) : existing.skippedJson;
    const endedAt = typeof body.endedAt === "string" ? new Date(body.endedAt) : existing.endedAt;
    const endedEarly = typeof body.endedEarly === "boolean" ? body.endedEarly : existing.endedEarly;

    const incomingActivities = Array.isArray(body.activities) ? body.activities : [];

    const updated = await prisma.$transaction(async (tx) => {
      for (const act of incomingActivities) {
        if (!act || typeof act.id !== "string") continue;
        await tx.activity.upsert({
          where: { id: act.id },
          update: {
            answer: typeof act.answer === "string" ? act.answer : "",
            cause: typeof act.cause === "string" ? act.cause : "",
            status: act.status === "interrupted" ? "interrupted" : "completed",
          },
          create: {
            id: act.id,
            sessionId: id,
            scenarioId: typeof act.scenarioId === "string" ? act.scenarioId : null,
            title: typeof act.title === "string" ? act.title : "Historia",
            emotion: typeof act.emotion === "string" ? act.emotion : "Alegría",
            answer: typeof act.answer === "string" ? act.answer : "",
            cause: typeof act.cause === "string" ? act.cause : "",
            status: act.status === "interrupted" ? "interrupted" : "completed",
            date: typeof act.date === "string" ? new Date(act.date) : new Date(),
          },
        });
      }

      return tx.practiceSession.update({
        where: { id },
        data: {
          cursor,
          phase,
          progressStep,
          progressAnswer,
          progressCause,
          skippedJson,
          endedAt,
          endedEarly,
        },
        include: {
          activities: { orderBy: { date: "asc" } },
          child: true,
        },
      });
    });

    return NextResponse.json({ session: serializeSession(updated) });
  } catch {
    return NextResponse.json({ error: "No se pudo actualizar la sesión." }, { status: 500 });
  }
}
