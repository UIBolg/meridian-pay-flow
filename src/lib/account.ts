import { useSyncExternalStore } from "react";
import { dayKey, t } from "@/lib/i18n";
import {
  categories,
  monthlyTotals,
  openingBalance,
  sampleCards,
  sampleInvoices,
  samplePeople,
  sampleTransactions,
  weeklySpending,
  type Invoice,
  type Person,
  type Purpose,
  sampleUser,
  type Txn,
} from "@/lib/mock-data";
import { currentUser, isMatch, onUserChange, scramble, useUser } from "@/lib/user";

export type Card = (typeof sampleCards)[number];
type Account = {
  balance: number;
  transactions: Txn[];
  cards: Card[];
  people: Person[];
  /** Ids of the last people paid, newest first. */
  recent: string[];
  invoices: Invoice[];
  settings: { twoFactor: boolean; email: boolean; push: boolean; weekly: boolean };
  /** Scrambled. Chosen the first time it is needed. A real bank would keep it on its server. */
  pin: string | null;
  /** Adds the sample months and week to the charts. */
  sampleCharts: boolean;
};

const sample: Account = {
  balance: openingBalance,
  transactions: sampleTransactions(),
  cards: sampleCards,
  people: samplePeople,
  recent: ["p1", "p2", "p3", "p4", "p5"],
  invoices: sampleInvoices(),
  settings: { twoFactor: true, email: true, push: true, weekly: false },
  pin: null,
  sampleCharts: true,
};

/** What a person who just signed up starts with. */
const empty: Account = {
  balance: 0,
  transactions: [],
  cards: [],
  people: [],
  recent: [],
  invoices: [],
  settings: { twoFactor: false, email: true, push: true, weekly: false },
  pin: null,
  sampleCharts: false,
};

/** Change the number when the saved shape changes, so old saves are ignored. */
const STORAGE_KEY = "wared-account-2";

/** Each person's data is saved apart. */
const currentId = () => (currentUser() ?? sampleUser).id;
const startOf = (id: string) => (id === sampleUser.id ? sample : empty);
const storageKey = (id: string) => (id === sampleUser.id ? STORAGE_KEY : `${STORAGE_KEY}-${id}`);

function load(id: string): Account {
  const start = startOf(id);
  try {
    const saved = localStorage.getItem(storageKey(id));
    if (!saved) return start;
    const data = { ...start, ...(JSON.parse(saved) as Account) };
    // Sample payments added in a later version also reach accounts saved before it.
    const known = new Set(data.transactions.map((x) => x.id));
    const missing = start.transactions.filter((x) => !known.has(x.id));
    return { ...data, transactions: [...data.transactions, ...missing] };
  } catch {
    return start;
  }
}

let account = load(currentId());
const listeners = new Set<() => void>();
onUserChange(() => {
  account = load(currentId());
  listeners.forEach((notify) => notify());
});

/** Whole fils, so sums stay exact. */
const toFils = (value: number) => Math.round(value * 1000);
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function update(next: Partial<Account>) {
  account = { ...account, ...next };
  try {
    localStorage.setItem(storageKey(currentId()), JSON.stringify(account));
  } catch {
    // Storage can be full or blocked. The app still works until it is closed.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Live account data, saved on the device. */
export function useAccount() {
  return useSyncExternalStore(
    subscribe,
    () => account,
    () => sample,
  );
}

/** Returns a function that brings everything back. */
export function resetAccount() {
  const before = account;
  update(startOf(currentId()));
  return () => update(before);
}

export const setPin = async (pin: string) => update({ pin: await scramble(pin) });

/** For someone who is not signed in yet. */
export const wantsLogInCode = (id: string) => load(id).settings.twoFactor;

/** After a password reset the PIN is chosen again, so a forgotten PIN has a way out too. */
export function forgetPin(id: string) {
  const data = load(id);
  if (!data.pin) return;
  try {
    localStorage.setItem(storageKey(id), JSON.stringify({ ...data, pin: null }));
  } catch {
    // Nothing is saved on this device, so there is no PIN to forget.
  }
  if (id === currentId()) account = load(id);
}

export async function isPin(typed: string) {
  const { pin } = account;
  if (!pin) return false;
  // Earlier versions saved the four digits as they are. Scramble them the first time they are used.
  if (/^\d{4}$/.test(pin)) {
    if (pin === typed) await setPin(pin);
    return pin === typed;
  }
  return isMatch(typed, pin);
}

export const setSetting = (key: keyof Account["settings"], on: boolean) =>
  update({ settings: { ...account.settings, [key]: on } });

function addTxn(txn: Omit<Txn, "id" | "day" | "added">) {
  const added: Txn = { ...txn, id: newId(), day: dayKey(), added: true };
  update({
    balance: (toFils(account.balance) + toFils(txn.amount)) / 1000,
    transactions: [added, ...account.transactions],
  });
  return added;
}

export function sendMoney(person: Person, amount: number, purpose: Purpose | null, note: string) {
  update({ recent: [person.id, ...account.recent.filter((id) => id !== person.id)].slice(0, 5) });
  return addTxn({
    merchant: person.name,
    category: purpose ?? "Transfer",
    amount: -amount,
    bank: person.bank,
    last4: person.last4,
    note: note.trim() || undefined,
  });
}

export const cardKinds = {
  plastic: { name: "Plastic card", network: "VISA" },
  online: { name: "Online card", network: "MC" },
};
export type CardKind = keyof typeof cardKinds;

/** The newest card comes first. It lasts three years. */
export function addCard(label: string, kind: CardKind, limit: number) {
  const now = new Date();
  const card: Card = {
    id: newId(),
    label,
    last4: String(Math.floor(1000 + Math.random() * 9000)),
    expiry: `${String(now.getMonth() + 1).padStart(2, "0")}/${(now.getFullYear() + 3) % 100}`,
    network: cardKinds[kind].network,
    limit,
    spent: 0,
    frozen: false,
  };
  update({ cards: [card, ...account.cards] });
  return card;
}

export function setFrozen(cardId: string, frozen: boolean) {
  update({ cards: account.cards.map((c) => (c.id === cardId ? { ...c, frozen } : c)) });
}

export function setLimit(cardId: string, limit: number) {
  update({ cards: account.cards.map((c) => (c.id === cardId ? { ...c, limit } : c)) });
}

export const limitUsed = (card: Card) => Math.min(100, Math.round((card.spent / card.limit) * 100));

export type PersonDetails = Omit<Person, "id">;

/** Adds a person, or updates the one with `id`. */
export function savePerson(details: PersonDetails, id?: string) {
  const person: Person = { ...details, id: id ?? newId() };
  update({
    people: id
      ? account.people.map((p) => (p.id === id ? person : p))
      : [...account.people, person],
  });
  return person;
}

/** Past payments and invoices keep the name. Returns a function that puts the person back. */
export function removePerson(id: string) {
  const { people, recent } = account;
  const removed = people.find((p) => p.id === id);
  update({ people: people.filter((p) => p.id !== id), recent: recent.filter((r) => r !== id) });
  return () => {
    if (removed) update({ people: [...account.people, removed], recent });
  };
}

export function createInvoice(client: Person, work: string, amount: number, due: string) {
  const number = Math.max(...account.invoices.map((i) => i.number), 1039) + 1;
  const invoice: Invoice = {
    id: newId(),
    number,
    client: client.name,
    work,
    amount,
    due,
  };
  update({ invoices: [invoice, ...account.invoices] });
  return invoice;
}

/** Returns a function that puts the invoice back. */
export function removeInvoice(id: string) {
  const { invoices } = account;
  update({ invoices: invoices.filter((i) => i.id !== id) });
  return () => update({ invoices });
}

export const markSent = (id: string) =>
  update({ invoices: account.invoices.map((i) => (i.id === id ? { ...i, sent: true } : i)) });

/**
 * A CliQ transfer arrives. When its note is the number of an unpaid invoice and the amount is
 * the same, it settles that invoice. Any other transfer is only added to the payments.
 */
export function receiveCliq(from: string, amount: number, note: string) {
  const invoice = account.invoices.find(
    (i) => !i.txnId && String(i.number) === note.trim() && toFils(i.amount) === toFils(amount),
  );
  const sender = account.people.find((p) => p.name === from);
  const txn = addTxn({
    merchant: from,
    category: invoice ? "Invoice" : "CliQ transfer",
    amount,
    bank: sender?.bank,
    last4: sender?.last4,
    ...(invoice ? { invoiceNumber: invoice.number } : { note: note.trim() || undefined }),
  });
  if (invoice)
    update({
      invoices: account.invoices.map((i) =>
        i.id === invoice.id ? { ...i, sent: true, txnId: txn.id } : i,
      ),
    });
}

export function statusOf(invoice: Invoice) {
  if (invoice.txnId) return "paid";
  return invoice.due < dayKey() ? "late" : "unpaid";
}

/** The last money sent to this person. */
export const lastSentTo = (person: Person, transactions: Txn[]) =>
  transactions.find(
    (x) =>
      x.amount < 0 &&
      x.merchant === person.name &&
      x.bank === person.bank &&
      x.last4 === person.last4,
  );

/** What clients still owe. */
export function owed(invoices: Invoice[]) {
  const open = invoices.filter((i) => !i.txnId);
  return {
    total: open.reduce((sum, i) => sum + i.amount, 0),
    count: open.length,
    late: open.filter((i) => statusOf(i) === "late").length,
  };
}

const sum = (txns: Txn[]) => txns.reduce((total, txn) => total + Math.abs(txn.amount), 0);

/** Spending for the last seven days, today last. Includes money sent in the app. */
export function weekOf(transactions: Txn[]) {
  return weeklySpending.map((sampleAmount, i) => {
    const amount = account.sampleCharts ? sampleAmount : 0;
    const day = dayKey(i - 6);
    const sent = transactions.filter((x) => x.added && x.amount < 0 && x.day === day);
    return { day, amount: amount + sum(sent) };
  });
}

/** Income and spending per month, this month last. Includes money moved in the app. */
export function monthsOf(transactions: Txn[], count: number) {
  const now = new Date();
  return monthlyTotals
    .map((sampleMonth, i) => {
      const base = account.sampleCharts ? sampleMonth : { spent: 0, income: 0 };
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1, 12);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const moved = transactions.filter((x) => x.added && x.day.startsWith(key));
      const sent = sum(moved.filter((x) => x.amount < 0));
      return {
        key,
        date,
        sent,
        spent: base.spent + sent,
        income: base.income + sum(moved.filter((x) => x.amount > 0)),
      };
    })
    .slice(-count);
}

/** Spending by group, biggest first. Adds up to the total spent in the same months. */
export function groupsOf(months: ReturnType<typeof monthsOf>) {
  const total = months.reduce((all, m) => all + m.spent, 0);
  const sent = months.reduce((all, m) => all + m.sent, 0);
  return [
    ...categories.map((c) => ({ name: c.name, amount: ((total - sent) * c.share) / 100 })),
    ...(sent > 0 ? [{ name: "Transfers", amount: sent }] : []),
  ]
    .filter((g) => g.amount > 0)
    .map((g) => ({ ...g, percent: Math.round((g.amount / total) * 100) }))
    .sort((a, b) => b.amount - a.amount);
}

/** The signed-in person. Screens are only shown after signing in. */
export const useOwner = () => useUser() ?? sampleUser;

/** The bank name that stands for a CliQ name instead of an account. */
export const CLIQ = "CliQ";

/** The end of the account, or the whole CliQ name. */
export const accountEnd = (p: { bank: string; last4: string }) =>
  p.bank === CLIQ ? p.last4 : `•••• ${p.last4}`;

export const accountOf = (p: { bank: string; last4: string }) => `${t(p.bank)} ${accountEnd(p)}`;

/** Matches what is on screen and the original text, so search works in both languages. */
export const matches = (query: string, parts: (string | number | undefined)[]) =>
  parts
    .flatMap((part) => (part === undefined ? [] : [String(part), t(String(part))]))
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase());
