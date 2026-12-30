import { useSyncExternalStore } from "react";
import { t } from "@/lib/i18n";
import { samplePassword, sampleUser } from "@/lib/mock-data";
import { preview } from "@/lib/preview";

/**
 * Demo accounts. There is no server: accounts stay on this device, no email is sent, and this is
 * not secure login. A real bank would do everything in this file on its own servers.
 */
export type User = {
  id: string;
  name: string;
  email: string;
  business?: string;
  phone?: string;
  /** The short name clients type in their bank app to pay with CliQ. */
  cliqName: string;
  last4: string;
};
/** `password` is scrambled. The one the person typed is never saved. */
type SavedUser = User & { password: string };

/** The name on invoices and on the account. */
export const businessOf = (owner: User) => t(owner.business ?? owner.name);

export const BANK = "Wared";

/** Made from the person's id, with real check digits. No real bank uses the code WARD. */
export function ibanOf({ id, last4 }: Pick<User, "id" | "last4">) {
  const middle = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e10, 7);
  const account = `WARD0001${String(middle).padStart(14, "0")}${last4}`;
  // Letters count as 10 to 35, and JO00 goes to the end. The rest of a division by 97 gives the check.
  const digits = `${account}JO00`.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  const rest = [...digits].reduce((n, d) => (n * 10 + Number(d)) % 97, 0);
  return `JO${String(98 - rest).padStart(2, "0")}${account}`;
}

/** In groups of four, which is easier to read. */
export const spaced = (iban: string) => iban.replace(/(.{4})(?=.)/g, "$1 ");

const USERS_KEY = "wared-users";
const SESSION_KEY = "wared-session";
const LAST_EMAIL_KEY = "wared-last-email";
/** Who logged in on this phone and didn't log out. */
const KNOWN_KEY = "wared-known";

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

/** Ends when the app is closed. */
function savedSession() {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

let user = find(savedSession() ?? read<string | null>(KNOWN_KEY, null));
const listeners = new Set<() => void>();

/** Someone who is known here only needs Face ID or the PIN after the app was closed or left open. */
let locked = !!user && !savedSession();
const lockListeners = new Set<() => void>();
export const useLocked = () =>
  useSyncExternalStore(
    (listener) => {
      lockListeners.add(listener);
      return () => {
        lockListeners.delete(listener);
      };
    },
    () => locked,
    () => false,
  );
function setLocked(next: boolean) {
  if (locked === next) return;
  locked = next;
  saveSession();
  lockListeners.forEach((notify) => notify());
}
export const lock = () => user && setLocked(true);
export const unlock = () => setLocked(false);

function saveSession() {
  try {
    if (user && !locked) sessionStorage.setItem(SESSION_KEY, user.id);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // The person stays signed in until the page is loaded again.
  }
}

/** Locks the app when it comes back after some minutes in the background. Call once. */
export function lockWhenAway(minutes = 3) {
  let left = 0;
  const listen = () => {
    if (document.visibilityState === "hidden") left = Date.now();
    else if (left && Date.now() - left >= minutes * 60_000) lock();
  };
  document.addEventListener("visibilitychange", listen);
  return () => document.removeEventListener("visibilitychange", listen);
}

export const currentUser = () => user;

/** Ready on the login screen the next time. */
export const lastEmail = () => read(LAST_EMAIL_KEY, "");

export function onUserChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The signed-in person, or null when signed out. */
export const useUser = () => useSyncExternalStore(onUserChange, currentUser, () => null);

/** Logs in, or logs out with null. After logging out the password is needed again. */
export function openSession(id: string | null) {
  user = find(id);
  setLocked(false);
  saveSession();
  write(KNOWN_KEY, user?.id ?? null);
  if (user) write(LAST_EMAIL_KEY, user.email);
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

export type Problem =
  | "offline"
  | "failed"
  | "email-used"
  | "cliq-used"
  | "code-wrong"
  | "code-old"
  | "no-account"
  | "log-in-wrong";

export const isOffline = () => preview().connection === "offline" || navigator.onLine === false;

/** Stands in for a trip to a server. */
export async function trip(): Promise<Problem | null> {
  await new Promise((done) => setTimeout(done, preview().connection === "slow" ? 4000 : 700));
  return isOffline() ? "offline" : null;
}

const CODE_LASTS = 10 * 60 * 1000;
/** A code only works for what it was sent for. */
export type CodeFor = "sign-up" | "log-in" | "reset";
let sent: { email: string; use: CodeFor; code: string; until: number } | null = null;

/** The code is shown on screen, because the demo can't send messages. */
export const sentCode = (email: string, use: CodeFor) =>
  sent?.email === email && sent.use === use ? sent.code : null;

const byEmail = (email: string) => [sampleUser, ...users].find((u) => u.email === email);

export async function sendCode(email: string, use: CodeFor): Promise<Problem | null> {
  const problem = await trip();
  if (problem) return problem;
  if (use === "sign-up" && byEmail(email)) return "email-used";
  if (use === "reset" && !byEmail(email)) return "no-account";
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, "0");
  sent = { email, use, code, until: Date.now() + CODE_LASTS };
  return null;
}

export async function checkCode(
  email: string,
  use: CodeFor,
  code: string,
): Promise<Problem | null> {
  const problem = await trip();
  if (problem) return problem;
  if (preview().code === "expired" || !sent || sent.until < Date.now()) return "code-old";
  return sentCode(email, use) === code ? null : "code-wrong";
}

/** Checks the email and password. The person stays signed out until `openSession`. */
export async function logIn(
  email: string,
  password: string,
): Promise<{ user: User } | { problem: Problem }> {
  const problem = await trip();
  if (problem) return { problem };
  const found = byEmail(email);
  const saved = users.find((u) => u.id === found?.id)?.password;
  try {
    // The sample password is public. It works until someone resets it.
    const right = saved ? await isMatch(password, saved) : password === samplePassword;
    return found && right ? { user: found } : { problem: "log-in-wrong" };
  } catch {
    return { problem: "failed" };
  }
}

export async function changePassword(
  email: string,
  password: string,
): Promise<{ user: User } | { problem: Problem }> {
  const problem = await trip();
  if (problem) return { problem };
  const found = byEmail(email);
  if (!found) return { problem: "no-account" };
  try {
    const changed: SavedUser = { ...found, password: await scramble(password) };
    users = [...users.filter((u) => u.id !== found.id), changed];
    write(USERS_KEY, users);
    sent = null;
    return { user: found };
  } catch {
    return { problem: "failed" };
  }
}

/** Saves the account. The person stays signed out until `openSession`. */
export async function register(
  details: Pick<User, "name" | "email" | "cliqName"> & { business: string; phone: string },
  password: string,
): Promise<{ user: User } | { problem: Problem }> {
  const problem = await trip();
  if (problem) return { problem };
  if (byEmail(details.email)) return { problem: "email-used" };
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
