import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Account, Card, DB, Payee, SessionRecord, Transaction, UserRecord } from "./types";
import type { Backend } from "./store";
import { buildNewUserData } from "./seed";

/** Minimal D1 types, so the app does not need Cloudflare worker types. */
interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  all<T>(): Promise<{ results?: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface D1Like {
  prepare(query: string): D1Stmt;
  batch(statements: D1Stmt[]): Promise<unknown>;
}

const DDL = {
  users: `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    initials TEXT NOT NULL,
    member_since TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  sessions: `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  )`,
  accounts: `CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    number TEXT NOT NULL,
    balance_cents INTEGER NOT NULL,
    currency TEXT NOT NULL,
    tint TEXT NOT NULL,
    apr_bps INTEGER
  )`,
  cards: `CREATE TABLE IF NOT EXISTS cards (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    account_id TEXT NOT NULL,
    label TEXT NOT NULL,
    network TEXT NOT NULL,
    last4 TEXT NOT NULL,
    exp_month INTEGER NOT NULL,
    exp_year INTEGER NOT NULL,
    frozen INTEGER NOT NULL,
    monthly_limit_cents INTEGER NOT NULL,
    spent_cents INTEGER NOT NULL,
    kind TEXT NOT NULL
  )`,
  payees: `CREATE TABLE IF NOT EXISTS payees (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    bank TEXT NOT NULL,
    account_number TEXT NOT NULL
  )`,
  transactions: `CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    account_id TEXT NOT NULL,
    card_id TEXT,
    date TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    merchant TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    reference TEXT NOT NULL,
    note TEXT
  )`,
};

const SCHEMA = Object.values(DDL);

export async function getD1(): Promise<D1Like | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = (env as { DB?: D1Like }).DB;
    return db ?? null;
  } catch {
    return null;
  }
}

let schemaReady: Promise<void> | null = null;

async function tableColumns(db: D1Like, table: string) {
  const res = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
  return (res.results ?? []).map((r) => String(r.name));
}

async function isSchemaCurrent(db: D1Like) {
  const userTables = await db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('users', 'sessions', 'accounts', 'cards', 'payees', 'transactions')")
    .all<{ name: string }>();
  const names = new Set((userTables.results ?? []).map((r) => String(r.name)));
  if (names.size < 6) return false;
  const accountCols = await tableColumns(db, "accounts");
  const transactionCols = await tableColumns(db, "transactions");
  return accountCols.includes("user_id") && transactionCols.includes("user_id");
}

async function ensureSchema(db: D1Like) {
  if (!schemaReady) {
    schemaReady = (async () => {
      if (!(await isSchemaCurrent(db))) {
        const stale = ["transactions", "cards", "payees", "accounts", "sessions", "users", "app_user"];
        await db.batch(stale.map((table) => db.prepare(`DROP TABLE IF EXISTS ${table}`)));
      }
      await db.batch(SCHEMA.map((sql) => db.prepare(sql)));
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

type Row = Record<string, unknown>;

function toUserRecord(row: Row): UserRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    initials: String(row.initials),
    memberSince: String(row.member_since),
    passwordSalt: String(row.password_salt),
    passwordHash: String(row.password_hash),
  };
}

function toAccount(row: Row): Account {
  return {
    id: String(row.id),
    name: String(row.name),
    kind: row.kind as Account["kind"],
    number: String(row.number),
    balanceCents: Number(row.balance_cents),
    currency: String(row.currency),
    tint: row.tint as Account["tint"],
    aprBps: row.apr_bps === null || row.apr_bps === undefined ? undefined : Number(row.apr_bps),
  };
}

function toCard(row: Row): Card {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    label: String(row.label),
    network: String(row.network),
    last4: String(row.last4),
    expMonth: Number(row.exp_month),
    expYear: Number(row.exp_year),
    frozen: Number(row.frozen) === 1,
    monthlyLimitCents: Number(row.monthly_limit_cents),
    spentCents: Number(row.spent_cents),
    kind: row.kind as Card["kind"],
  };
}

function toPayee(row: Row): Payee {
  return {
    id: String(row.id),
    name: String(row.name),
    bank: String(row.bank),
    accountNumber: String(row.account_number),
  };
}

function toTransaction(row: Row): Transaction {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    cardId: row.card_id === null || row.card_id === undefined ? undefined : String(row.card_id),
    date: String(row.date),
    amountCents: Number(row.amount_cents),
    merchant: String(row.merchant),
    category: String(row.category),
    status: row.status as Transaction["status"],
    reference: String(row.reference),
    note: row.note === null || row.note === undefined ? undefined : String(row.note),
  };
}

function toSession(row: Row): SessionRecord {
  return {
    tokenHash: String(row.token_hash),
    userId: String(row.user_id),
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
  };
}

function insertDataStatements(db: D1Like, userId: string, data: DB): D1Stmt[] {
  const statements: D1Stmt[] = [];

  for (const a of data.accounts) {
    statements.push(
      db
        .prepare(
          "INSERT INTO accounts (id, user_id, name, kind, number, balance_cents, currency, tint, apr_bps) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(a.id, userId, a.name, a.kind, a.number, a.balanceCents, a.currency, a.tint, a.aprBps ?? null),
    );
  }

  for (const c of data.cards) {
    statements.push(
      db
        .prepare(
          "INSERT INTO cards (id, user_id, account_id, label, network, last4, exp_month, exp_year, frozen, monthly_limit_cents, spent_cents, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(
          c.id,
          userId,
          c.accountId,
          c.label,
          c.network,
          c.last4,
          c.expMonth,
          c.expYear,
          c.frozen ? 1 : 0,
          c.monthlyLimitCents,
          c.spentCents,
          c.kind,
        ),
    );
  }

  for (const p of data.payees) {
    statements.push(
      db
        .prepare("INSERT INTO payees (id, user_id, name, bank, account_number) VALUES (?, ?, ?, ?, ?)")
        .bind(p.id, userId, p.name, p.bank, p.accountNumber),
    );
  }

  for (const t of data.transactions) {
    statements.push(
      db
        .prepare(
          "INSERT INTO transactions (id, user_id, account_id, card_id, date, amount_cents, merchant, category, status, reference, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(
          t.id,
          userId,
          t.accountId,
          t.cardId ?? null,
          t.date,
          t.amountCents,
          t.merchant,
          t.category,
          t.status,
          t.reference,
          t.note ?? null,
        ),
    );
  }

  return statements;
}

async function requireD1(): Promise<D1Like> {
  const db = await getD1();
  if (!db) throw new Error("D1 binding is not available.");
  await ensureSchema(db);
  return db;
}

export const d1Backend: Backend = {
  async findUserByEmail(email) {
    const db = await requireD1();
    const row = await db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first<Row>();
    return row ? toUserRecord(row) : null;
  },

  async findUserById(id) {
    const db = await requireD1();
    const row = await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<Row>();
    return row ? toUserRecord(row) : null;
  },

  async insertUserWithData(user, data) {
    const db = await requireD1();
    const statements: D1Stmt[] = [
      db
        .prepare(
          "INSERT INTO users (id, name, email, initials, member_since, password_salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(user.id, user.name, user.email, user.initials, user.memberSince, user.passwordSalt, user.passwordHash, new Date().toISOString()),
      ...insertDataStatements(db, user.id, data),
    ];
    await db.batch(statements);
  },

  async getSession(tokenHash) {
    const db = await requireD1();
    const row = await db.prepare("SELECT * FROM sessions WHERE token_hash = ?").bind(tokenHash).first<Row>();
    return row ? toSession(row) : null;
  },

  async insertSession(session) {
    const db = await requireD1();
    await db.batch([
      db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(
        session.tokenHash,
        session.userId,
        session.createdAt,
        session.expiresAt,
      ),
      db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(new Date().toISOString()),
    ]);
  },

  async deleteSession(tokenHash) {
    const db = await requireD1();
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
  },

  async readUserData(userId) {
    const db = await requireD1();
    const [accounts, cards, payees, transactions] = (await db.batch([
      db.prepare("SELECT * FROM accounts WHERE user_id = ?").bind(userId),
      db.prepare("SELECT * FROM cards WHERE user_id = ?").bind(userId),
      db.prepare("SELECT * FROM payees WHERE user_id = ?").bind(userId),
      db.prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC").bind(userId),
    ])) as { results?: Row[] }[];

    return {
      user: { id: userId, name: "", email: "", initials: "", memberSince: "" },
      accounts: (accounts.results ?? []).map(toAccount),
      cards: (cards.results ?? []).map(toCard),
      payees: (payees.results ?? []).map(toPayee),
      transactions: (transactions.results ?? []).map(toTransaction),
    };
  },

  async replaceUserData(userId, data) {
    const db = await requireD1();
    const statements: D1Stmt[] = [
      db.prepare("DELETE FROM transactions WHERE user_id = ?").bind(userId),
      db.prepare("DELETE FROM cards WHERE user_id = ?").bind(userId),
      db.prepare("DELETE FROM payees WHERE user_id = ?").bind(userId),
      db.prepare("DELETE FROM accounts WHERE user_id = ?").bind(userId),
      ...insertDataStatements(db, userId, data),
    ];
    await db.batch(statements);
  },
};

export { buildNewUserData };
