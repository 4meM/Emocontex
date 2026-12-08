import { NextResponse } from "next/server";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";

export async function GET() {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  try {
    const body = await request.json();
    const preferences = {
      sound: typeof body.sound === "boolean" ? body.sound : user.preferences.sound,
      largeText: typeof body.largeText === "boolean" ? body.largeText : user.preferences.largeText,
      reducedMotion:
        typeof body.reducedMotion === "boolean" ? body.reducedMotion : user.preferences.reducedMotion,
      ...(typeof body.voiceURI === "string" ? { voiceURI: body.voiceURI } : {}),
      ...(typeof body.speechRate === "number" ? { speechRate: body.speechRate } : {}),
    };

    await prisma.user.update({
      where: { id: user.id },
      data: { preferencesJson: JSON.stringify(preferences) },
    });

    return NextResponse.json({ preferences });
  } catch {
    return NextResponse.json({ error: "No se pudieron guardar las preferencias." }, { status: 500 });
  }
}
