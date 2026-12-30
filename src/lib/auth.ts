import { cookies } from "next/headers";
import type { User } from "./types";
import { getUserBySessionToken } from "./store";

export const SESSION_COOKIE = "lumen_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export async function getSessionUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getUserBySessionToken(token);
}

export async function requireApiUser(): Promise<{ user: User } | Response> {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }
  return { user };
}

export async function getSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export function sessionCookieOptions(request: Request) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE,
    secure: new URL(request.url).protocol === "https:",
  };
}
