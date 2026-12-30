import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { updateUserDb } from "@/lib/store";

const MAX_DEPOSIT_CENTS = 25_000_00;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiUser();
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { amount?: number | string };
  const amountCents = Math.round(Number(body.amount) * 100);

  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return NextResponse.json({ error: "Enter an amount greater than $0." }, { status: 400 });
  }
  if (amountCents > MAX_DEPOSIT_CENTS) {
    return NextResponse.json({ error: "The limit for one deposit is $25,000." }, { status: 400 });
  }

  try {
    const result = await updateUserDb(auth.user.id, (db) => {
      const account = db.accounts.find((a) => a.id === id);
      if (!account) throw new Error("The account was not found.");

      account.balanceCents += amountCents;
      const timestamp = new Date().toISOString();
      db.transactions.unshift({
        id: `tx_${Date.now()}_dep`,
        accountId: account.id,
        date: timestamp,
        amountCents,
        merchant: "Deposit from external bank",
        category: "Deposit",
        status: "completed",
        reference: `DEP-${Date.now().toString(36).toUpperCase()}`,
        note: "Instant deposit",
      });
      return { balanceCents: account.balanceCents };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The deposit failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
