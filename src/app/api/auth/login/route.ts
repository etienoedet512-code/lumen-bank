import { NextResponse } from "next/server";
import { SESSION_COOKIE, getSessionUser, sessionCookieOptions } from "@/lib/auth";
import { authenticateUser, startSession } from "@/lib/store";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (user) return NextResponse.json({ ok: true, user });

  const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (!email || !password) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  const account = await authenticateUser(email, password);
  if (!account) {
    return NextResponse.json({ error: "Email or password is not correct." }, { status: 401 });
  }

  const token = await startSession(account.id);
  const response = NextResponse.json({ ok: true, user: account });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(request));
  return response;
}
