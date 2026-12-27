import { useSyncExternalStore } from "react";
import { sampleUser } from "@/lib/mock-data";
import { preview } from "@/lib/preview";

/**
 * Demo accounts. There is no server: accounts stay on this device, no email is sent, and this is
 * not secure login. A real bank would do everything in this file on its own servers.
 */
export type User = {
  id: string;
  name: string;
  email: string;
  /** Missing on the sample account, which sends invoices in its owner's name. */
  business?: string;
  phone?: string;
  /** The short name clients type in their bank app to pay with CliQ. */
  cliqName: string;
  last4: string;
};
/** `password` is scrambled. The one the person typed is never saved. */
type SavedUser = User & { password: string };

const USERS_KEY = "wared-users";
const SESSION_KEY = "wared-session";

function read<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked. The app still works until it is closed.
  }
}

let users = read<SavedUser[]>(USERS_KEY, []);
const find = (id: string | null): User | null =>
  id === sampleUser.id ? sampleUser : (users.find((u) => u.id === id) ?? null);

let user = find(read<string | null>(SESSION_KEY, null));
const listeners = new Set<() => void>();

export const currentUser = () => user;

export function onUserChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The signed-in person, or null when signed out. */
export const useUser = () => useSyncExternalStore(onUserChange, currentUser, () => null);

export function openSession(id: string | null) {
  user = find(id);
  write(SESSION_KEY, id);
  listeners.forEach((notify) => notify());
}

const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

/** One-way: the result can't be turned back into the password or PIN. */
export async function scramble(secret: string, salt?: string) {
  const mix = salt ?? toText(crypto.getRandomValues(new Uint8Array(16)));
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(mix), iterations: 100_000 },
    key,
    256,
  );
  return `${mix}.${toText(new Uint8Array(bits))}`;
}

export const isMatch = async (secret: string, scrambled: string) =>
  (await scramble(secret, scrambled.split(".")[0])) === scrambled;

export type Problem = "offline" | "failed" | "email-used" | "cliq-used" | "code-wrong" | "code-old";

/** Stands in for a trip to a server. */
async function trip(): Promise<Problem | null> {
  const { connection } = preview();
  await new Promise((done) => setTimeout(done, connection === "slow" ? 4000 : 700));
  return connection === "offline" || !navigator.onLine ? "offline" : null;
}

const CODE_LASTS = 10 * 60 * 1000;
let sent: { email: string; code: string; until: number } | null = null;

/** The code is shown on screen, because the demo can't send email. */
export const sentCode = (email: string) => (sent?.email === email ? sent.code : null);

function makeCode(email: string) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, "0");
  sent = { email, code, until: Date.now() + CODE_LASTS };
}

export async function sendSignUpCode(email: string): Promise<Problem | null> {
  const problem = await trip();
  if (problem) return problem;
  if ([sampleUser, ...users].some((u) => u.email === email)) return "email-used";
  makeCode(email);
  return null;
}

export async function checkCode(email: string, code: string): Promise<Problem | null> {
  const problem = await trip();
  if (problem) return problem;
  if (preview().code === "expired" || !sent || sent.until < Date.now()) return "code-old";
  return sent.email === email && sent.code === code ? null : "code-wrong";
}

/** Saves the account. The person stays signed out until `openSession`. */
export async function register(
  details: Pick<User, "name" | "email" | "cliqName"> & { business: string; phone: string },
  password: string,
): Promise<{ user: User } | { problem: Problem }> {
  const problem = await trip();
  if (problem) return { problem };
  if ([sampleUser, ...users].some((u) => u.email === details.email))
    return { problem: "email-used" };
  if ([sampleUser, ...users].some((u) => u.cliqName === details.cliqName))
    return { problem: "cliq-used" };
  try {
    const added: SavedUser = {
      ...details,
      id: crypto.randomUUID(),
      last4: String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0]! % 9000)),
      password: await scramble(password),
    };
    users = [...users, added];
    write(USERS_KEY, users);
    sent = null;
    return { user: added };
  } catch {
    return { problem: "failed" };
  }
}
