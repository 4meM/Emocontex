import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma, ensureSqliteWal } from "@/app/lib/prisma";
import { createAuthToken, setSessionCookie, type UserRole } from "@/app/lib/auth";

export async function POST(request: Request) {
  await ensureSqliteWal();
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Ingresa tu correo y contraseña." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
    }

    const role: UserRole = user.role === "professional" ? "professional" : "caregiver";
    const token = await createAuthToken({ sub: user.id, role });
    await setSessionCookie(token, request);

    let preferences = { sound: true, largeText: false, reducedMotion: true };
    try {
      preferences = { ...preferences, ...JSON.parse(user.preferencesJson) };
    } catch {
      // keep defaults
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role,
        preferences,
      },
    });
  } catch {
    return NextResponse.json({ error: "No se pudo iniciar sesión." }, { status: 500 });
  }
}
