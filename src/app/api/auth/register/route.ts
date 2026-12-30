import { NextResponse } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { createUser, startSession } from "@/lib/store";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    email?: string;
    password?: string;
  };
  const name = (body.name ?? "").trim().replace(/\s+/g, " ");
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (name.length < 2) {
    return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  }
  if (name.length > 80) {
    return NextResponse.json({ error: "The name is too long." }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 120) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Use at least 8 characters for your password." }, { status: 400 });
  }
  if (password.length > 200) {
    return NextResponse.json({ error: "The password is too long." }, { status: 400 });
  }

  const user = await createUser({ name, email, password });
  if (!user) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const token = await startSession(user.id);
  const response = NextResponse.json({ ok: true, user }, { status: 201 });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(request));
  return response;
}
