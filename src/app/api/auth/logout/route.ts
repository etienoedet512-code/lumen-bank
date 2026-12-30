import { NextResponse } from "next/server";
import { SESSION_COOKIE, getSessionToken, sessionCookieOptions } from "@/lib/auth";
import { endSession } from "@/lib/store";

export async function POST(request: Request) {
  const token = await getSessionToken();
  if (token) await endSession(token);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(request), maxAge: 0 });
  return response;
}
