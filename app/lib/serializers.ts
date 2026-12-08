import type {
  Activity as PrismaActivity,
  ChildProfile as PrismaChildProfile,
  Feedback as PrismaFeedback,
  PracticeSession as PrismaPracticeSession,
  Scenario as PrismaScenario,
} from "@prisma/client";
import type { Activity, Context, Emotion, Scenario } from "./scenarios";
import type { PracticeSession } from "./sessions";
import type { Feedback } from "./evaluation";

export type ChildProfileDTO = {
  id: string;
  alias: string;
  ageRange: string;
  notes: string;
  createdAt: string;
};

export type PracticeSessionDTO = PracticeSession & {
  childId?: string | null;
  childAlias?: string | null;
};

export function serializeScenario(s: PrismaScenario): Scenario {
  return {
    id: s.id,
    title: s.title,
    context: s.context as Context,
    emotion: s.emotion as Emotion,
    description: s.description,
    story: s.story,
    explanation: s.explanation,
    cause: s.cause,
    status: (s.status === "published" || s.status === "review" ? s.status : "draft"),
    scene: s.scene,
    age: s.age,
  };
}

export function serializeActivity(a: PrismaActivity): Activity {
  return {
    id: a.id,
    scenarioId: a.scenarioId ?? undefined,
    title: a.title,
    emotion: a.emotion as Emotion,
    answer: a.answer,
    cause: a.cause,
    status: a.status === "interrupted" ? "interrupted" : "completed",
    date: a.date.toISOString(),
  };
}

export function serializeSession(
  s: PrismaPracticeSession & { activities: PrismaActivity[]; child?: PrismaChildProfile | null }
): PracticeSessionDTO {
  let scenarioIds: string[] = [];
  let skipped: string[] = [];
  try {
    scenarioIds = JSON.parse(s.scenarioIdsJson);
  } catch {
    scenarioIds = [];
  }
  try {
    skipped = JSON.parse(s.skippedJson);
  } catch {
    skipped = [];
  }
  return {
    version: 2,
    id: s.id,
    startedAt: s.startedAt.toISOString(),
    scenarioIds,
    cursor: s.cursor,
    phase: (s.phase === "activity" || s.phase === "handoff" ? s.phase : "introduction"),
    progress: {
      step: s.progressStep,
      answer: s.progressAnswer,
      cause: s.progressCause,
    },
    activities: s.activities.map(serializeActivity),
    skipped,
    ...(s.endedAt ? { endedAt: s.endedAt.toISOString() } : {}),
    ...(s.endedEarly ? { endedEarly: true } : {}),
    childId: s.childId,
    childAlias: s.child?.alias ?? null,
  };
}

export function serializeChild(c: PrismaChildProfile): ChildProfileDTO {
  return {
    id: c.id,
    alias: c.alias,
    ageRange: c.ageRange,
    notes: c.notes,
    createdAt: c.createdAt.toISOString(),
  };
}

export function serializeFeedback(f: PrismaFeedback): Feedback {
  return {
    id: f.id,
    date: f.date.toISOString(),
    screen: f.screen,
    observation: f.observation,
    suggestion: f.suggestion,
  };
}
