import { useMemo, useSyncExternalStore } from "react";
import { dayKey, t } from "@/lib/i18n";
import {
  openingBalance,
  sampleCards,
  sampleInvoices,
  samplePeople,
  sampleTransactions,
  type Invoice,
  type Person,
  type Purpose,
  sampleUser,
  type Txn,
} from "@/lib/mock-data";
import {
  currentUser,
  isMatch,
  onUserChange,
  scramble,
  trip,
  useUser,
  type Problem,
  type User,
} from "@/lib/user";

export type Card = (typeof sampleCards)[number];
type Account = {
  balance: number;
  transactions: Txn[];
  cards: Card[];
  people: Person[];
  /** Ids of the last people paid, newest first. */
  recent: string[];
  invoices: Invoice[];
  settings: { twoFactor: boolean };
  /** Scrambled. Chosen the first time it is needed. A real bank would keep it on its server. */
  pin: string | null;
  /** The first step on a new Home. */
  seenDetails: boolean;
  /** Only when it was changed in Settings. */
  business?: string | undefined;
};

/** Writes the invoice numbers on the payments that paid them. The invoices are the only source. */
function numbered(transactions: Txn[], invoices: Invoice[]) {
  const numbers = new Map<string, number[]>();
  for (const { number, payments } of invoices)
    for (const { txnId } of payments)
      if (number) numbers.set(txnId, [...(numbers.get(txnId) ?? []), number]);
  return transactions.map((x) =>
    String(x.invoiceNumbers ?? "") === String(numbers.get(x.id) ?? "")
      ? x
      : { ...x, invoiceNumbers: numbers.get(x.id) },
  );
}

const sample: Account = {
  balance: openingBalance,
  transactions: numbered(sampleTransactions(), sampleInvoices()),
  cards: sampleCards,
  people: samplePeople,
  recent: ["p1", "p4", "p2", "p3", "p5"],
  invoices: sampleInvoices(),
  settings: { twoFactor: true },
  pin: null,
  seenDetails: true,
  business: undefined,
};

/** What a person who just signed up starts with. */
const empty: Account = {
  balance: 0,
  transactions: [],
  cards: [],
  people: [],
  recent: [],
  invoices: [],
  settings: { twoFactor: false },
  pin: null,
  seenDetails: false,
};

/** Change a number when the saved shape changes, so old saves are ignored. */
const SAMPLE_KEY = "wared-account-4";
const STORAGE_KEY = "wared-account-2";

/** Each person's data is saved apart. */
const currentId = () => (currentUser() ?? sampleUser).id;
const startOf = (id: string) => (id === sampleUser.id ? sample : empty);
const storageKey = (id: string) => (id === sampleUser.id ? SAMPLE_KEY : `${STORAGE_KEY}-${id}`);

/** Earlier versions kept one payment for each invoice. */
type SavedInvoice = Omit<Invoice, "payments"> & {
  payments?: Invoice["payments"];
  txnId?: string;
};

function load(id: string): Account {
  const start = startOf(id);
  try {
    const saved = localStorage.getItem(storageKey(id));
    if (!saved) return start;
    const data = { ...start, ...(JSON.parse(saved) as Account) };
    // The sample payments and due dates follow today's date, so the charts never go empty.
    const fresh = new Map(start.invoices.map((i) => [i.id, i]));
    const invoices = (data.invoices as SavedInvoice[]).map(({ txnId, ...i }) => ({
      ...i,
      ...(i.sent && { due: fresh.get(i.id)?.due ?? i.due }),
      ...(i.sent && { sentOn: fresh.get(i.id)?.sentOn ?? i.sentOn }),
      payments: i.payments ?? (txnId ? [{ txnId, amount: i.amount }] : []),
    }));
    const transactions = [...data.transactions.filter((x) => x.added), ...start.transactions].sort(
      (a, b) => b.day.localeCompare(a.day),
    );
    return { ...data, invoices, transactions: numbered(transactions, invoices) };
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
  if (next.invoices) account.transactions = numbered(account.transactions, account.invoices);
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

/** The account right now, outside a screen. */
export const readAccount = () => account;

/** Live account data, saved on the device. */
export function useAccount() {
  return useSyncExternalStore(subscribe, readAccount, () => sample);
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

export const markDetailsSeen = () => {
  if (!account.seenDetails) update({ seenDetails: true });
};

function addTxn(txn: Omit<Txn, "id" | "day" | "added">) {
  const added: Txn = { ...txn, id: newId(), day: dayKey(), added: true };
  update({
    balance: (toFils(account.balance) + toFils(txn.amount)) / 1000,
    transactions: [added, ...account.transactions],
  });
  return added;
}

/** Banks are closed on Friday and Saturday, so those days don't count. */
export function workingDaysFrom(start: string, count: number) {
  const date = new Date(`${start}T12:00`);
  for (let left = count; left > 0;) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 5 && date.getDay() !== 6) left -= 1;
  }
  return dayKey(0, date);
}

export const isInstant = (p: { bank: string }) => p.bank === "Wared" || p.bank === CLIQ;

/** Still between the two banks. */
export const isOnTheWay = (txn: Txn) => !!txn.arrives && txn.arrives > dayKey();

/** Nothing changes in the account unless the answer is a payment. */
export async function sendMoney(
  person: Person,
  amount: number,
  purpose: Purpose | null,
  note: string,
): Promise<{ txn: Txn } | { problem: Problem }> {
  const problem = await trip();
  if (problem) return { problem };
  update({ recent: [person.id, ...account.recent.filter((id) => id !== person.id)].slice(0, 5) });
  const txn = addTxn({
    merchant: person.name,
    category: purpose ?? "Transfer",
    amount: -amount,
    bank: person.bank,
    last4: person.last4,
    note: note.trim() || undefined,
    ...(!isInstant(person) && { arrives: workingDaysFrom(dayKey(), 2) }),
  });
  return { txn };
}

export const cardKinds = {
  plastic: { name: "Plastic card", network: "VISA" },
  online: { name: "Online card", network: "MC" },
};
export type CardKind = keyof typeof cardKinds;

/** The newest card comes first. */
export function addCard(label: string, kind: CardKind, limit: number) {
  const card: Card = {
    id: newId(),
    label,
    last4: newLast4(),
    expiry: newExpiry(),
    network: cardKinds[kind].network,
    limit,
    frozen: false,
  };
  update({ cards: [card, ...account.cards] });
  return card;
}

/** Made up from the card's id. The last check fails on purpose, so it can't be anyone's real card. */
export function cardSecrets({ id, last4, network }: Card) {
  const seed = [...`${id}${last4}`].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e9, 7);
  const start = network === "VISA" ? "4" : "5";
  const number = start + String(seed).padStart(11, "0") + last4;
  const luhn = [...number].reverse().reduce((all, d, i) => {
    const n = Number(d) * (i % 2 ? 2 : 1);
    return all + (n > 9 ? n - 9 : n);
  }, 0);
  const real = luhn % 10 === 0;
  return {
    number: real ? `${start}9${number.slice(2)}` : number,
    cvv: String(seed % 1000).padStart(3, "0"),
  };
}

const newLast4 = () => String(Math.floor(1000 + Math.random() * 9000));
/** Cards last three years. */
function newExpiry() {
  const now = new Date();
  return `${String(now.getMonth() + 1).padStart(2, "0")}/${(now.getFullYear() + 3) % 100}`;
}

/** Same name, limit and activity, with a new number. Returns the end of it. */
export function replaceCard(cardId: string) {
  const last4 = newLast4();
  update({
    cards: account.cards.map((c) =>
      c.id === cardId ? { ...c, last4, expiry: newExpiry(), frozen: false } : c,
    ),
  });
  return last4;
}

export function setFrozen(cardId: string, frozen: boolean) {
  update({ cards: account.cards.map((c) => (c.id === cardId ? { ...c, frozen } : c)) });
}

export function setLimit(cardId: string, limit: number) {
  update({ cards: account.cards.map((c) => (c.id === cardId ? { ...c, limit } : c)) });
}

const sum = (txns: Txn[]) =>
  txns.reduce((total, txn) => total + Math.abs(toFils(txn.amount)), 0) / 1000;

/** A card's limit covers the last 30 days, today included. */
export const CARD_DAYS = 30;
export const recentOn = (card: Card, transactions: Txn[]) =>
  transactions.filter(
    (x) => x.cardId === card.id && x.amount < 0 && x.day > dayKey(-CARD_DAYS) && x.day <= dayKey(),
  );
export const spentOn = (card: Card, transactions: Txn[]) => sum(recentOn(card, transactions));

export const limitUsed = (card: Card, transactions: Txn[]) =>
  Math.min(100, Math.round((spentOn(card, transactions) / card.limit) * 100));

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

export type InvoiceDetails = Pick<Invoice, "client" | "work" | "amount"> & { days: number };

/** Adds a draft, or updates the one with `id`. It has no number, and nobody owes it, until it is sent. */
export function saveDraft({ days, ...details }: InvoiceDetails, id?: string) {
  const draft: Invoice = { ...details, days, due: dayKey(days), id: id ?? newId(), payments: [] };
  update({
    invoices: id
      ? account.invoices.map((i) => (i.id === id ? draft : i))
      : [draft, ...account.invoices],
  });
  return draft;
}

/** The same client, work and amount again, for a mistake or for work that repeats. */
export const copyInvoice = ({ client, work, amount, days = 14 }: Invoice) =>
  saveDraft({ client, work, amount, days });

/** Only a draft can be deleted. Returns a function that puts it back. */
export function removeDraft(draft: Invoice) {
  update({ invoices: account.invoices.filter((i) => i.id !== draft.id) });
  return () => update({ invoices: [draft, ...account.invoices] });
}

/** What a draft becomes when it is sent. The number is the next one that was never used. */
export function asSent(invoice: Invoice): Invoice {
  if (invoice.sent) return invoice;
  const number = Math.max(...account.invoices.map((i) => i.number ?? 0), 1039) + 1;
  return {
    ...invoice,
    number: invoice.number ?? number,
    sent: true,
    sentOn: dayKey(),
    due: invoice.days ? dayKey(invoice.days) : invoice.due,
  };
}

const changeInvoice = (id: string, change: (invoice: Invoice) => Invoice) =>
  update({ invoices: account.invoices.map((i) => (i.id === id ? change(i) : i)) });

export const markSent = (id: string) => changeInvoice(id, asSent);

/** A sent invoice is never deleted, so its number stays used. */
export const cancelInvoice = (id: string) =>
  changeInvoice(id, (i) => ({ ...i, cancelled: dayKey() }));

const paidFils = (invoice: Invoice) =>
  invoice.payments.reduce((all, p) => all + toFils(p.amount), 0);
export const paidOf = (invoice: Invoice) => paidFils(invoice) / 1000;
export const leftOf = (invoice: Invoice) => (toFils(invoice.amount) - paidFils(invoice)) / 1000;

export function statusOf(invoice: Invoice) {
  if (invoice.cancelled) return "cancelled";
  if (!invoice.sent) return "draft";
  if (leftOf(invoice) <= 0) return "paid";
  if (invoice.due < dayKey()) return "late";
  return invoice.payments.length > 0 ? "part" : "unpaid";
}

/** Sent, and not all paid. */
export const isOpen = (invoice: Invoice) =>
  !!invoice.sent && !invoice.cancelled && leftOf(invoice) > 0;

/** What is left of money that came in, after the invoices it already paid. */
export const unmatched = (txn: Txn, invoices: Invoice[]) =>
  txn.amount <= 0
    ? 0
    : (toFils(txn.amount) -
        invoices
          .flatMap((i) => i.payments)
          .filter((p) => p.txnId === txn.id)
          .reduce((all, p) => all + toFils(p.amount), 0)) /
      1000;

/** Money from this client that no invoice explains yet, newest first. */
export const maybeFor = (invoice: Invoice, { transactions, invoices }: Account) =>
  isOpen(invoice)
    ? transactions.filter((x) => x.merchant === invoice.client && unmatched(x, invoices) > 0)
    : [];

/** Uses a payment for an invoice, as much as both allow. Returns a function that takes it back. */
export function match(txn: Txn, invoice: Invoice) {
  const amount = Math.min(unmatched(txn, account.invoices), leftOf(invoice));
  changeInvoice(invoice.id, (i) => ({
    ...i,
    payments: [...i.payments, { txnId: txn.id, amount }],
  }));
  return () => unmatch(txn.id, invoice.id);
}

/** Returns a function that matches them again. */
export function unmatch(txnId: string, invoiceId: string) {
  const before = account.invoices.find((i) => i.id === invoiceId)?.payments ?? [];
  changeInvoice(invoiceId, (i) => ({
    ...i,
    payments: i.payments.filter((p) => p.txnId !== txnId),
  }));
  return () => changeInvoice(invoiceId, (i) => ({ ...i, payments: before }));
}

/**
 * A CliQ transfer arrives. When its note is the number of an open invoice, it pays that invoice,
 * or a part of it. Any other transfer waits in the payments, and can be matched by hand.
 */
export function receiveCliq(from: string, amount: number, note: string) {
  const sender = account.people.find((p) => p.name === from);
  const txn = addTxn({
    merchant: from,
    category: "CliQ transfer",
    amount,
    bank: sender?.bank || undefined,
    last4: sender?.last4 || undefined,
    note: note.trim() || undefined,
  });
  const invoice = account.invoices.find((i) => isOpen(i) && String(i.number) === note.trim());
  if (invoice) match(txn, invoice);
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
  const open = invoices.filter(isOpen);
  return {
    total: open.reduce((sum, i) => sum + toFils(leftOf(i)), 0) / 1000,
    count: open.length,
    late: open.filter((i) => statusOf(i) === "late").length,
  };
}

/** Money out for each of the last seven days, today last. */
export const weekOf = (transactions: Txn[]) =>
  Array.from({ length: 7 }, (_, i) => {
    const day = dayKey(i - 6);
    return { day, amount: sum(transactions.filter((x) => x.amount < 0 && x.day === day)) };
  });

/** Money in and out for each month, this month last. */
export function monthsOf(transactions: Txn[], count: number) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - count + 1 + i, 1, 12);
    const key = dayKey(0, date).slice(0, 7);
    const all = transactions.filter((x) => x.day.startsWith(key));
    return {
      key,
      date,
      spent: sum(all.filter((x) => x.amount < 0)),
      income: sum(all.filter((x) => x.amount > 0)),
    };
  });
}

/** Money in and out of some payments. */
export const totalsOf = (transactions: Txn[]) => ({
  income: sum(transactions.filter((x) => x.amount > 0)),
  spent: sum(transactions.filter((x) => x.amount < 0)),
});

/** The payments in the same months as `monthsOf`. */
export const inMonths = (transactions: Txn[], months: { key: string }[]) =>
  transactions.filter((x) => months.some((m) => x.day.startsWith(m.key)));

function groupBy(txns: Txn[], nameOf: (txn: Txn) => string) {
  const names = [...new Set(txns.map(nameOf))];
  return names
    .map((name) => ({ name, amount: sum(txns.filter((x) => nameOf(x) === name)) }))
    .sort((a, b) => b.amount - a.amount);
}

/** Money out by type, biggest first. The small ones are together at the end, so it adds up to all of it. */
export function groupsOf(transactions: Txn[]) {
  const out = transactions.filter((x) => x.amount < 0);
  const total = sum(out);
  const groups = groupBy(out, (x) => (x.category === "Transfer" ? "Transfers" : x.category));
  const big = groups.filter((g) => g.name !== "Other").slice(0, 5);
  const rest = (toFils(total) - big.reduce((all, g) => all + toFils(g.amount), 0)) / 1000;
  return [...big, ...(rest > 0 ? [{ name: "Other", amount: rest }] : [])].map((g) => ({
    ...g,
    percent: Math.round((g.amount / total) * 100),
  }));
}

/** The five places where the cards were used most. */
export function topPlaces(transactions: Txn[]) {
  const paid = transactions.filter((x) => x.amount < 0 && x.cardId);
  return groupBy(paid, (x) => x.merchant)
    .slice(0, 5)
    .map((g) => ({ ...g, category: paid.find((x) => x.merchant === g.name)?.category ?? "" }));
}

/** The signed-in person. Screens are only shown after signing in. */
export function useOwner(): User {
  const user = useUser() ?? sampleUser;
  const { business } = useAccount();
  return useMemo(() => (business ? { ...user, business } : user), [user, business]);
}

export const setBusiness = (business: string) => update({ business });

/** The bank name that stands for a CliQ name instead of an account. */
export const CLIQ = "CliQ";

/** The end of the account, or the whole CliQ name. */
export const accountEnd = (p: { bank: string; last4: string }) =>
  p.bank === CLIQ ? p.last4 : `•••• ${p.last4}`;

export const accountOf = (p: { bank: string; last4: string }) =>
  p.bank ? `${t(p.bank)} ${accountEnd(p)}` : t("No account yet");

/** Matches what is on screen and the original text, so search works in both languages. */
export const matches = (query: string, parts: (string | number | undefined)[]) =>
  parts
    .flatMap((part) => (part === undefined ? [] : [String(part), t(String(part))]))
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase());
