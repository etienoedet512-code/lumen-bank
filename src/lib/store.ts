import { promises as fs } from "node:fs";
import path from "node:path";
import type { DB, SessionRecord, Store, Transaction, User, UserRecord } from "./types";
import { d1Backend, getD1 } from "./d1";
import { buildNewUserData } from "./seed";
import { hashPassword, hashToken, makeId, randomToken, verifyPassword } from "./password";

const DB_PATH = path.join(process.cwd(), "data", "db.json");
const SESSION_DAYS = 30;

export interface Backend {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  insertUserWithData(user: UserRecord, data: DB): Promise<void>;
  getSession(tokenHash: string): Promise<SessionRecord | null>;
  insertSession(session: SessionRecord): Promise<void>;
  deleteSession(tokenHash: string): Promise<void>;
  readUserData(userId: string): Promise<DB>;
  replaceUserData(userId: string, data: DB): Promise<void>;
}

function emptyStore(): Store {
  return { users: [], sessions: [], accounts: [], cards: [], payees: [], transactions: [] };
}

async function loadLocal(): Promise<Store> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<Store>;
    if (!Array.isArray(parsed.users)) return emptyStore();
    return {
      users: parsed.users,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      payees: Array.isArray(parsed.payees) ? parsed.payees : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return emptyStore();
  }
}

async function saveLocal(store: Store) {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
}

const localBackend: Backend = {
  async findUserByEmail(email) {
    const store = await loadLocal();
    return store.users.find((u) => u.email === email) ?? null;
  },

  async findUserById(id) {
    const store = await loadLocal();
    return store.users.find((u) => u.id === id) ?? null;
  },

  async insertUserWithData(user, data) {
    const store = await loadLocal();
    store.users.push(user);
    store.accounts.push(...data.accounts.map((a) => ({ ...a, userId: user.id })));
    store.cards.push(...data.cards.map((c) => ({ ...c, userId: user.id })));
    store.payees.push(...data.payees.map((p) => ({ ...p, userId: user.id })));
    store.transactions.push(...data.transactions.map((t) => ({ ...t, userId: user.id })));
    await saveLocal(store);
  },

  async getSession(tokenHash) {
    const store = await loadLocal();
    return store.sessions.find((s) => s.tokenHash === tokenHash) ?? null;
  },

  async insertSession(session) {
    const store = await loadLocal();
    const now = new Date().toISOString();
    store.sessions = store.sessions.filter((s) => s.expiresAt >= now && s.tokenHash !== session.tokenHash);
    store.sessions.push(session);
    await saveLocal(store);
  },

  async deleteSession(tokenHash) {
    const store = await loadLocal();
    store.sessions = store.sessions.filter((s) => s.tokenHash !== tokenHash);
    await saveLocal(store);
  },

  async readUserData(userId) {
    const store = await loadLocal();
    return {
      user: { id: userId, name: "", email: "", initials: "", memberSince: "" },
      accounts: store.accounts.filter((a) => a.userId === userId).map(({ userId: _userId, ...rest }) => rest),
      cards: store.cards.filter((c) => c.userId === userId).map(({ userId: _userId, ...rest }) => rest),
      payees: store.payees.filter((p) => p.userId === userId).map(({ userId: _userId, ...rest }) => rest),
      transactions: store.transactions
        .filter((t) => t.userId === userId)
        .map(({ userId: _userId, ...rest }) => rest),
    };
  },

  async replaceUserData(userId, data) {
    const store = await loadLocal();
    store.accounts = [
      ...store.accounts.filter((a) => a.userId !== userId),
      ...data.accounts.map((a) => ({ ...a, userId })),
    ];
    store.cards = [...store.cards.filter((c) => c.userId !== userId), ...data.cards.map((c) => ({ ...c, userId }))];
    store.payees = [...store.payees.filter((p) => p.userId !== userId), ...data.payees.map((p) => ({ ...p, userId }))];
    store.transactions = [
      ...store.transactions.filter((t) => t.userId !== userId),
      ...data.transactions.map((t) => ({ ...t, userId })),
    ];
    await saveLocal(store);
  },
};

async function backend(): Promise<Backend> {
  return (await getD1()) ? d1Backend : localBackend;
}

let writeQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next as Promise<T>;
}

function publicUser(record: UserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    initials: record.initials,
    memberSince: record.memberSince,
  };
}

function initialsOf(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

export async function createUser(input: { name: string; email: string; password: string }): Promise<User | null> {
  return serialize(async () => {
    const b = await backend();
    const email = input.email.trim().toLowerCase();
    if (await b.findUserByEmail(email)) return null;

    const name = input.name.trim().replace(/\s+/g, " ");
    const passwordSalt = randomToken(16);
    const passwordHash = await hashPassword(input.password, passwordSalt);
    const record: UserRecord = {
      id: makeId("usr"),
      name,
      email,
      initials: initialsOf(name, email),
      memberSince: new Date().toISOString().slice(0, 10),
      passwordSalt,
      passwordHash,
    };
    const data: DB = { user: publicUser(record), ...buildNewUserData() };

    try {
      await b.insertUserWithData(record, data);
    } catch (error) {
      if (await b.findUserByEmail(email)) return null;
      throw error;
    }
    return publicUser(record);
  });
}

export async function authenticateUser(emailInput: string, password: string): Promise<User | null> {
  return serialize(async () => {
    const b = await backend();
    const record = await b.findUserByEmail(emailInput.trim().toLowerCase());
    if (!record) return null;
    const ok = await verifyPassword(password, record.passwordSalt, record.passwordHash);
    return ok ? publicUser(record) : null;
  });
}

export async function startSession(userId: string): Promise<string> {
  return serialize(async () => {
    const b = await backend();
    const token = randomToken(32);
    const now = new Date();
    await b.insertSession({
      tokenHash: await hashToken(token),
      userId,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
    });
    return token;
  });
}

export async function getUserBySessionToken(token: string): Promise<User | null> {
  return serialize(async () => {
    const b = await backend();
    const tokenHash = await hashToken(token);
    const session = await b.getSession(tokenHash);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      await b.deleteSession(tokenHash);
      return null;
    }
    const record = await b.findUserById(session.userId);
    return record ? publicUser(record) : null;
  });
}

export async function endSession(token: string): Promise<void> {
  return serialize(async () => {
    const b = await backend();
    await b.deleteSession(await hashToken(token));
  });
}

export async function readUserDb(userId: string): Promise<DB> {
  return serialize(async () => {
    const b = await backend();
    const record = await b.findUserById(userId);
    if (!record) throw new Error("User not found");
    const data = await b.readUserData(userId);
    return { ...data, user: publicUser(record) };
  });
}

export async function updateUserDb<T>(userId: string, mutate: (db: DB) => T | Promise<T>): Promise<T> {
  return serialize(async () => {
    const b = await backend();
    const record = await b.findUserById(userId);
    if (!record) throw new Error("User not found");
    const data = await b.readUserData(userId);
    const db: DB = { ...data, user: publicUser(record) };
    const result = await mutate(db);
    await b.replaceUserData(userId, db);
    return result;
  });
}

export function sortTransactions(list: Transaction[]) {
  return [...list].sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

export function monthKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}`;
}

export function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}`;
}
