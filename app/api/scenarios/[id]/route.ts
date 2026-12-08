import { NextResponse } from "next/server";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/lib/auth";
import { serializeScenario } from "@/app/lib/serializers";
import { contexts, emotions } from "@/app/lib/scenarios";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  await ensureSqliteWal();
  const { id } = await context.params;
  const user = await getCurrentUser();
  const scenario = await prisma.scenario.findUnique({ where: { id } });

  if (!scenario || (scenario.status !== "published" && user?.role !== "professional")) {
    return NextResponse.json({ error: "Escenario no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ scenario: serializeScenario(scenario) });
}

export async function PATCH(request: Request, context: RouteContext) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }
  if (user.role !== "professional") {
    return NextResponse.json({ error: "Solo un profesional puede editar escenarios." }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.scenario.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Escenario no encontrado." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : existing.title;
    const story = typeof body.story === "string" ? body.story.trim() : existing.story;
    const cause = typeof body.cause === "string" ? body.cause.trim() : existing.cause;
    const explanation = typeof body.explanation === "string" ? body.explanation.trim() : existing.explanation;
    const ctx = contexts.includes(body.context) ? body.context : existing.context;
    const emotion = emotions.includes(body.emotion) ? body.emotion : existing.emotion;
    const status = ["published", "review", "draft"].includes(body.status) ? body.status : existing.status;

    if (!title || !story || !cause || !explanation) {
      return NextResponse.json(
        { error: "Completa título, historia, causa y explicación." },
        { status: 400 }
      );
    }

    const updated = await prisma.scenario.update({
      where: { id },
      data: {
        title,
        context: ctx,
        emotion,
        description: typeof body.description === "string" && body.description.trim() ? body.description.trim() : story,
        story,
        cause,
        explanation,
        status,
        scene: typeof body.scene === "number" ? body.scene : existing.scene,
        age: typeof body.age === "string" && body.age.trim() ? body.age.trim() : existing.age,
      },
    });

    return NextResponse.json({ scenario: serializeScenario(updated) });
  } catch {
    return NextResponse.json({ error: "No se pudo actualizar el escenario." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }
  if (user.role !== "professional") {
    return NextResponse.json({ error: "Solo un profesional puede eliminar escenarios." }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    await prisma.scenario.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Escenario no encontrado." }, { status: 404 });
  }
}
