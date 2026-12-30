import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { updateUserDb } from "@/lib/store";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiUser();
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as {
    frozen?: boolean;
    monthlyLimitCents?: number;
  };

  try {
    const card = await updateUserDb(auth.user.id, (db) => {
      const found = db.cards.find((c) => c.id === id);
      if (!found) throw new Error("The card was not found.");

      if (typeof body.frozen === "boolean") found.frozen = body.frozen;

      if (body.monthlyLimitCents !== undefined) {
        const limit = Math.round(Number(body.monthlyLimitCents));
        if (!Number.isFinite(limit) || limit < 0 || limit > 1_000_000) {
          throw new Error("The monthly limit must be between $0 and $10,000.");
        }
        found.monthlyLimitCents = limit;
      }
      return found;
    });
    return NextResponse.json({ ok: true, card });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The card could not be updated.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
