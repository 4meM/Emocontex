import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { initialScenarios } from "../app/lib/scenarios";

const prisma = new PrismaClient();

async function main() {
  await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
  await prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000;");

  const passwordHash = await bcrypt.hash("emocontex123", 10);

  const professional = await prisma.user.upsert({
    where: { email: "profesional@emocontex.pe" },
    update: {},
    create: {
      email: "profesional@emocontex.pe",
      name: "Psic. Demo Profesional",
      passwordHash,
      role: "professional",
    },
  });

  const caregiver = await prisma.user.upsert({
    where: { email: "cuidador@emocontex.pe" },
    update: {},
    create: {
      email: "cuidador@emocontex.pe",
      name: "Familiar Demo",
      passwordHash,
      role: "caregiver",
    },
  });

  const existingChildren = await prisma.childProfile.count({
    where: { ownerId: caregiver.id },
  });
  if (existingChildren === 0) {
    await prisma.childProfile.create({
      data: {
        alias: "Participante A",
        ageRange: "8–12 años",
        notes: "Perfil de ejemplo sin datos personales reales.",
        ownerId: caregiver.id,
      },
    });
  }

  for (const s of initialScenarios) {
    await prisma.scenario.upsert({
      where: { id: s.id },
      update: {},
      create: {
        id: s.id,
        title: s.title,
        context: s.context,
        emotion: s.emotion,
        description: s.description,
        story: s.story,
        explanation: s.explanation,
        cause: s.cause,
        status: s.status,
        scene: s.scene,
        age: s.age,
        authorId: professional.id,
      },
    });
  }

  console.log("Seed completado: usuarios demo y 16 escenarios iniciales listos.");
}

main()
  .catch((error) => {
    console.error("Error en seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
