import { NextResponse } from "next/server";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/lib/auth";
import { serializeChild } from "@/app/lib/serializers";

export async function GET() {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const children = await prisma.childProfile.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ children: children.map(serializeChild) });
}

export async function POST(request: Request) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const alias = typeof body.alias === "string" ? body.alias.trim() : "";
    const ageRange = typeof body.ageRange === "string" && body.ageRange.trim() ? body.ageRange.trim() : "8–12 años";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 300) : "";

    if (!alias || alias.length < 2 || alias.length > 50) {
      return NextResponse.json(
        { error: "Ingresa un alias o código de 2 a 50 caracteres (sin nombres completos)." },
        { status: 400 }
      );
    }

    const child = await prisma.childProfile.create({
      data: {
        alias,
        ageRange,
        notes,
        ownerId: user.id,
      },
    });

    return NextResponse.json({ child: serializeChild(child) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo crear el perfil." }, { status: 500 });
  }
}
