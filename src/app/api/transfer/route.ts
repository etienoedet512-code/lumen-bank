import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { updateUserDb } from "@/lib/store";
import type { Transaction } from "@/lib/types";

const MAX_TRANSFER_CENTS = 50_000_00;

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth instanceof Response) return auth;

  const body = (await request.json().catch(() => ({}))) as {
    fromAccountId?: string;
    destinationType?: "account" | "payee";
    destinationId?: string;
    amount?: number | string;
    memo?: string;
  };

  const fromId = body.fromAccountId ?? "";
  const type = body.destinationType;
  const destId = body.destinationId ?? "";
  const amountCents = Math.round(Number(body.amount) * 100);
  const memo = (body.memo ?? "").trim().slice(0, 80);

  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return NextResponse.json({ error: "Enter an amount greater than $0." }, { status: 400 });
  }
  if (amountCents > MAX_TRANSFER_CENTS) {
    return NextResponse.json({ error: "The limit for one transfer is $50,000." }, { status: 400 });
  }
  if (type !== "account" && type !== "payee") {
    return NextResponse.json({ error: "Choose a destination." }, { status: 400 });
  }

  try {
    const result = await updateUserDb(auth.user.id, (db) => {
      const from = db.accounts.find((a) => a.id === fromId);
      if (!from) throw new Error("The source account was not found.");

      const reference = `TRF-${Date.now().toString(36).toUpperCase()}`;
      const timestamp = new Date().toISOString();
      const amount = amountCents / 100;
      const amountLabel = `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

      if (type === "account") {
        const to = db.accounts.find((a) => a.id === destId);
        if (!to) throw new Error("The destination account was not found.");
        if (to.id === from.id) throw new Error("Choose two different accounts.");
        if (from.balanceCents < amountCents) throw new Error("This account does not have enough funds.");

        from.balanceCents -= amountCents;
        to.balanceCents += amountCents;

        const out: Transaction = {
          id: `tx_${Date.now()}_out`,
          accountId: from.id,
          date: timestamp,
          amountCents: -amountCents,
          merchant: `Transfer to ${to.name}`,
          category: "Transfer",
          status: "completed",
          reference,
          note: memo || undefined,
        };
        const incoming: Transaction = {
          id: `tx_${Date.now()}_in`,
          accountId: to.id,
          date: timestamp,
          amountCents,
          merchant: `Transfer from ${from.name}`,
          category: "Transfer",
          status: "completed",
          reference,
          note: memo || undefined,
        };
        db.transactions.unshift(incoming, out);
        return { reference, balanceCents: from.balanceCents, label: `to ${to.name}` };
      }

      const payee = db.payees.find((p) => p.id === destId);
      if (!payee) throw new Error("The payee was not found.");
      if (from.balanceCents < amountCents) throw new Error("This account does not have enough funds.");

      from.balanceCents -= amountCents;
      db.transactions.unshift({
        id: `tx_${Date.now()}_pay`,
        accountId: from.id,
        date: timestamp,
        amountCents: -amountCents,
        merchant: `Transfer to ${payee.name}`,
        category: "Transfer",
        status: "completed",
        reference,
        note: memo ? `${memo} · ${amountLabel}` : `${payee.bank} · ${amountLabel}`,
      });
      return { reference, balanceCents: from.balanceCents, label: `to ${payee.name}` };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The transfer failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
