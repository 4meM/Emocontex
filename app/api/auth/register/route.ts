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
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const role: UserRole = body.role === "professional" ? "professional" : "caregiver";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "La contraseña debe tener al menos 6 caracteres." }, { status: 400 });
    }
    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Ingresa tu nombre o alias." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Ya existe una cuenta registrada con ese correo." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, name, passwordHash, role },
    });

    const token = await createAuthToken({ sub: user.id, role });
    await setSessionCookie(token, request);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role,
          preferences: JSON.parse(user.preferencesJson),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "No se pudo completar el registro." }, { status: 500 });
  }
}
