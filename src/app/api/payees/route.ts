import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { readUserDb, updateUserDb } from "@/lib/store";
import { makeId } from "@/lib/password";

export async function GET() {
  const auth = await requireApiUser();
  if (auth instanceof Response) return auth;
  const db = await readUserDb(auth.user.id);
  return NextResponse.json({ payees: db.payees });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth instanceof Response) return auth;

  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    bank?: string;
    accountNumber?: string;
  };
  const name = (body.name ?? "").trim().slice(0, 60);
  const bank = (body.bank ?? "").trim().slice(0, 60);
  const accountNumber = (body.accountNumber ?? "").replace(/\s+/g, "");

  if (name.length < 2) {
    return NextResponse.json({ error: "Enter the payee name." }, { status: 400 });
  }
  if (bank.length < 2) {
    return NextResponse.json({ error: "Enter the bank name." }, { status: 400 });
  }
  if (!/^\d{6,17}$/.test(accountNumber)) {
    return NextResponse.json({ error: "The account number must have 6 to 17 digits." }, { status: 400 });
  }

  try {
    const payee = await updateUserDb(auth.user.id, (db) => {
      if (db.payees.length >= 12) throw new Error("The payee list is full. Remove a payee first.");
      if (db.payees.some((p) => p.accountNumber === accountNumber)) {
        throw new Error("A payee with this account number already exists.");
      }
      const created = {
        id: makeId("pay"),
        name,
        bank,
        accountNumber,
      };
      db.payees.push(created);
      return created;
    });
    return NextResponse.json({ ok: true, payee });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The payee could not be added.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
