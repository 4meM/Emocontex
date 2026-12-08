import { NextResponse } from "next/server";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/lib/auth";
import { serializeScenario } from "@/app/lib/serializers";
import { contexts, emotions } from "@/app/lib/scenarios";

export async function GET() {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  const where = user?.role === "professional" ? {} : { status: "published" };

  const scenarios = await prisma.scenario.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ scenarios: scenarios.map(serializeScenario) });
}

export async function POST(request: Request) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }
  if (user.role !== "professional") {
    return NextResponse.json({ error: "Solo un profesional puede crear escenarios." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const story = typeof body.story === "string" ? body.story.trim() : "";
    const cause = typeof body.cause === "string" ? body.cause.trim() : "";
    const explanation = typeof body.explanation === "string" ? body.explanation.trim() : "";
    const context = contexts.includes(body.context) ? body.context : "Colegio";
    const emotion = emotions.includes(body.emotion) ? body.emotion : "Alegría";
    const status = ["published", "review", "draft"].includes(body.status) ? body.status : "draft";
    const scene = typeof body.scene === "number" ? body.scene : contexts.indexOf(context) % 6;
    const age = typeof body.age === "string" && body.age.trim() ? body.age.trim() : "8–12 años";

    if (!title || !story || !cause || !explanation) {
      return NextResponse.json(
        { error: "Completa título, historia, causa y explicación." },
        { status: 400 }
      );
    }

    const created = await prisma.scenario.create({
      data: {
        title,
        context,
        emotion,
        description: typeof body.description === "string" && body.description.trim() ? body.description.trim() : story,
        story,
        cause,
        explanation,
        status,
        scene,
        age,
        authorId: user.id,
      },
    });

    return NextResponse.json({ scenario: serializeScenario(created) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo crear el escenario." }, { status: 500 });
  }
}
