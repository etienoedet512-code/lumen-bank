import type { Account, Card, DB } from "./types";
import { makeId, randomToken } from "./password";

function digits(count: number) {
  const out: string[] = [];
  while (out.length < count) {
    for (const ch of randomToken(8)) {
      if (ch >= "0" && ch <= "9") out.push(ch);
      if (out.length === count) break;
    }
  }
  return out.join("");
}

/** Accounts and cards for a newly registered user. Balances start at $0. */
export function buildNewUserData(): Pick<DB, "accounts" | "cards" | "payees" | "transactions"> {
  const everydayNumber = digits(4);
  const savingsNumber = digits(4);
  const virtualNumber = digits(4);
  const year = new Date().getFullYear();

  const everyday: Account = {
    id: makeId("acc"),
    name: "Everyday",
    kind: "checking",
    number: everydayNumber,
    balanceCents: 0,
    currency: "USD",
    tint: "emerald",
  };

  const savings: Account = {
    id: makeId("acc"),
    name: "High-Yield Savings",
    kind: "savings",
    number: savingsNumber,
    balanceCents: 0,
    currency: "USD",
    tint: "violet",
    aprBps: 420,
  };

  const cards: Card[] = [
    {
      id: makeId("card"),
      accountId: everyday.id,
      label: "Lumen Debit",
      network: "Visa",
      last4: everydayNumber,
      expMonth: new Date().getMonth() + 1,
      expYear: year + 4,
      frozen: false,
      monthlyLimitCents: 250000,
      spentCents: 0,
      kind: "physical",
    },
    {
      id: makeId("card"),
      accountId: everyday.id,
      label: "Online Virtual",
      network: "Visa",
      last4: virtualNumber,
      expMonth: new Date().getMonth() + 1,
      expYear: year + 3,
      frozen: false,
      monthlyLimitCents: 100000,
      spentCents: 0,
      kind: "virtual",
    },
  ];

  return {
    accounts: [everyday, savings],
    cards,
    payees: [],
    transactions: [],
  };
}
