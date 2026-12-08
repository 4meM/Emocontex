import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "emocontex_session";
export type UserRole = "professional" | "caregiver";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  preferences: {
    sound: boolean;
    largeText: boolean;
    reducedMotion: boolean;
    voiceURI?: string;
    speechRate?: number;
  };
};

function getSecret() {
  const secret = process.env.AUTH_SECRET || "emocontex-local-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function createAuthToken(payload: { sub: string; role: UserRole }) {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyAuthToken(token: string): Promise<{ sub: string; role: UserRole } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.sub !== "string") return null;
    const role: UserRole = payload.role === "professional" ? "professional" : "caregiver";
    return { sub: payload.sub, role };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string, request?: Request) {
  const cookieStore = await cookies();
  const forwardedProto = request?.headers.get("x-forwarded-proto");
  const isHttps = forwardedProto === "https" || request?.url.startsWith("https://");
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(isHttps),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifyAuthToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) return null;

  let preferences: SessionUser["preferences"] = {
    sound: true,
    largeText: false,
    reducedMotion: true,
  };
  try {
    const parsed = JSON.parse(user.preferencesJson);
    if (parsed && typeof parsed === "object") {
      preferences = { ...preferences, ...parsed };
    }
  } catch {
    // fallback to defaults
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role === "professional" ? "professional" : "caregiver",
    preferences,
  };
}
