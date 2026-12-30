export type AccountKind = "checking" | "savings" | "joint";
export type Tint = "emerald" | "violet" | "amber";

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  number: string;
  balanceCents: number;
  currency: string;
  tint: Tint;
  aprBps?: number;
}

export interface Card {
  id: string;
  accountId: string;
  label: string;
  network: string;
  last4: string;
  expMonth: number;
  expYear: number;
  frozen: boolean;
  monthlyLimitCents: number;
  spentCents: number;
  kind: "physical" | "virtual";
}

export interface Payee {
  id: string;
  name: string;
  bank: string;
  accountNumber: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  cardId?: string;
  date: string;
  amountCents: number;
  merchant: string;
  category: string;
  status: "completed" | "pending";
  reference: string;
  note?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  initials: string;
  memberSince: string;
}

export interface UserRecord extends User {
  passwordSalt: string;
  passwordHash: string;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

/** Data that belongs to one signed-in user. */
export interface DB {
  user: User;
  accounts: Account[];
  cards: Card[];
  payees: Payee[];
  transactions: Transaction[];
}

export type Owned<T> = T & { userId: string };

/** Local JSON fallback store. */
export interface Store {
  users: UserRecord[];
  sessions: SessionRecord[];
  accounts: Owned<Account>[];
  cards: Owned<Card>[];
  payees: Owned<Payee>[];
  transactions: Owned<Transaction>[];
}

export interface SpendingSlice {
  category: string;
  amountCents: number;
}

export interface MonthFlow {
  label: string;
  incomeCents: number;
  spendCents: number;
}
