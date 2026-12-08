import { NextResponse } from "next/server";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.childProfile.findUnique({ where: { id } });
  if (!existing || existing.ownerId !== user.id) {
    return NextResponse.json({ error: "Perfil no encontrado." }, { status: 404 });
  }

  await prisma.childProfile.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
