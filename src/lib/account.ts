import { useSyncExternalStore } from "react";
import {
  accountOf,
  allRecipients,
  balance as openingBalance,
  cards as openingCards,
  invoices as openingInvoices,
  transactions as openingTransactions,
  type Invoice,
  type Person,
  type Txn,
} from "@/lib/mock-data";

type Card = (typeof openingCards)[number];
type Account = {
  balance: number;
  transactions: Txn[];
  cards: Card[];
  people: Person[];
  /** Ids of the last people paid, newest first. */
  recent: string[];
  invoices: Invoice[];
};

const opening: Account = {
  balance: openingBalance,
  transactions: openingTransactions,
  cards: openingCards,
  people: allRecipients,
  recent: ["p1", "p2", "p3", "p4", "p5"],
  invoices: openingInvoices,
};

/** Change the number when the saved shape changes, so old saves are ignored. */
const STORAGE_KEY = "wared-account-1";

function load(): Account {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...opening, ...(JSON.parse(saved) as Account) } : opening;
  } catch {
    return opening;
  }
}

let account = load();
const listeners = new Set<() => void>();

const toCents = (value: number) => Math.round(value * 100);
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function update(next: Partial<Account>) {
  account = { ...account, ...next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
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
    () => opening,
  );
}

export const resetAccount = () => update(opening);

function addTxn(txn: Omit<Txn, "id" | "when">) {
  const added: Txn = { ...txn, id: newId(), when: "Today" };
  update({
    balance: (toCents(account.balance) + toCents(txn.amount)) / 100,
    transactions: [added, ...account.transactions],
  });
  return added;
}

export function sendMoney(person: Person, amount: number, note: string) {
  update({ recent: [person.id, ...account.recent.filter((id) => id !== person.id)].slice(0, 5) });
  return addTxn({
    merchant: person.name,
    category: "Transfer",
    amount: -amount,
    initials: person.initials,
    account: accountOf(person),
    note: note.trim() || undefined,
  });
}

export function setFrozen(cardId: string, frozen: boolean) {
  update({ cards: account.cards.map((c) => (c.id === cardId ? { ...c, frozen } : c)) });
}

export function setLimit(cardId: string, limit: number) {
  update({ cards: account.cards.map((c) => (c.id === cardId ? { ...c, limit } : c)) });
}

export const limitUsed = (card: Card) => Math.min(100, Math.round((card.spent / card.limit) * 100));

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/);
  const letters =
    words.length > 1 ? [words[0], words[1]].map((w) => [...w!][0]) : [...name.trim()].slice(0, 2);
  return letters.join("").toUpperCase();
}

export type PersonDetails = Pick<Person, "name" | "bank" | "last4">;

/** Adds a person, or updates the one with `id`. */
export function savePerson(details: PersonDetails, id?: string) {
  const person: Person = { ...details, id: id ?? newId(), initials: initialsOf(details.name) };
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
    initials: client.initials,
    work,
    amount,
    due,
    status: "unpaid",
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

/** The client's transfer arrives and settles the invoice. */
export function receivePayment(invoice: Invoice) {
  const client = account.people.find((p) => p.name === invoice.client);
  const txn = addTxn({
    merchant: invoice.client,
    category: `Invoice ${invoice.number}`,
    amount: invoice.amount,
    initials: invoice.initials,
    account: client && accountOf(client),
    invoiceId: invoice.id,
  });
  update({
    invoices: account.invoices.map((i) =>
      i.id === invoice.id ? { ...i, status: "paid", txnId: txn.id } : i,
    ),
  });
}

/** What clients still owe. */
export function owed(invoices: Invoice[]) {
  const open = invoices.filter((i) => i.status !== "paid");
  return {
    total: open.reduce((sum, i) => sum + i.amount, 0),
    count: open.length,
    late: open.filter((i) => i.status === "late").length,
  };
}
