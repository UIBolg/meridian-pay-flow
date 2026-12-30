import { dayKey } from "@/lib/i18n";
import type { User } from "@/lib/user";

/** The account holder in the sample data. */
export const sampleUser: User = {
  id: "sample",
  name: "Rana Haddad",
  business: "Studio Rana",
  email: "rana@studiorana.jo",
  cliqName: "RANASTUDIO",
  last4: "4821",
};
/** Shown on the login screen, so anyone can try it. */
export const samplePassword = "wared2026";

export type Txn = {
  id: string;
  merchant: string;
  category: string;
  amount: number;
  /** Like "2026-12-25". */
  day: string;
  /** Missing for account transfers, which don't use a card. */
  cardId?: string;
  /** The other side's bank and account, for transfers. */
  bank?: string | undefined;
  last4?: string | undefined;
  note?: string | undefined;
  /** The invoices this money paid, worked out from the invoices themselves. */
  invoiceNumbers?: number[] | undefined;
  /** The day a bank transfer reaches the other side. Missing when it is instant. */
  arrives?: string | undefined;
  /** Made in the app, so it is saved. The sample payments are made fresh each time. */
  added?: boolean;
};

/** The last 30 days, by hand: [days ago, name, type, card, amount]. */
const cardPayments: [number, string, string, string, number][] = [
  [0, "Carrefour", "Supplies", "c1", 42.35],
  [1, "Careem", "Transport", "c3", 4.25],
  [1, "Figma", "Subscriptions", "c2", 10.65],
  [1, "Zain", "Bills", "c1", 16.5],
  [2, "Blue Fig", "Dining", "c1", 6.5],
  [2, "Jarir Bookstore", "Supplies", "c1", 16.25],
  [3, "Royal Jordanian", "Travel", "c3", 186.4],
  [4, "Adobe", "Subscriptions", "c2", 24],
  [5, "City Print Shop", "Printing", "c1", 61.2],
  [6, "Blue Fig", "Dining", "c1", 29.5],
  [6, "Careem", "Transport", "c3", 9],
  [9, "Smart Buy", "Equipment", "c1", 245],
  [11, "Google Workspace", "Subscriptions", "c2", 18],
  [11, "Notion", "Subscriptions", "c2", 12],
  [13, "City Print Shop", "Printing", "c1", 88.5],
  [14, "Booking.com", "Travel", "c3", 214],
  [15, "Framer", "Subscriptions", "c2", 30],
  [16, "Careem", "Transport", "c3", 6.75],
  [17, "Carrefour", "Supplies", "c1", 36.1],
  [19, "JETT", "Transport", "c3", 37.5],
  [20, "Blue Fig", "Dining", "c1", 12],
  [24, "Jarir Bookstore", "Supplies", "c1", 27.5],
  [27, "Orange", "Bills", "c1", 31],
];

/** The months before that repeat, with other amounts. 0 skips a month. The card is left out for transfers. */
const monthlyPayments: [number, string, string, string | null, number[]][] = [
  [1, "Figma", "Subscriptions", "c2", [10.65]],
  [1, "Zain", "Bills", "c1", [16.5]],
  [2, "Omar Khalil", "Services", null, [120, 120, 150, 90, 180, 120]],
  [4, "Adobe", "Subscriptions", "c2", [24]],
  [4, "Dina Saleh", "Salary", null, [350]],
  [6, "Lina Mansour", "Supplies", null, [65.5, 48, 0, 72.5, 0, 55]],
  [7, "Carrefour", "Supplies", "c1", [38.2, 51.75, 29.4, 44.1, 33.6, 47.9]],
  [8, "Royal Jordanian", "Travel", "c3", [0, 0, 212.5, 0, 0, 186.4]],
  [9, "Booking.com", "Travel", "c3", [0, 0, 168, 0, 0, 232]],
  [10, "Blue Fig", "Dining", "c1", [21.5, 34, 18.25, 27.5, 15.75, 40]],
  [11, "Google Workspace", "Subscriptions", "c2", [18]],
  [12, "Jarir Bookstore", "Supplies", "c1", [14.5, 0, 32.25, 22, 0, 18.75]],
  [15, "City Print Shop", "Printing", "c1", [96, 142.5, 64, 118, 205, 78.5]],
  [18, "Careem", "Transport", "c3", [7.5, 11.25, 5, 9.75, 14, 6.5]],
  [22, "Smart Buy", "Equipment", "c1", [0, 129, 0, 0, 389, 0]],
  [27, "Orange", "Bills", "c1", [31]],
];

/** Invoices that were paid in the last 30 days, then the ones that repeat before that. */
const paidInvoices: [number, string, string, number][] = [
  [4, "Salma Nasser", "Landing page", 620],
  [12, "Jasmine Bakery", "Menu design", 480],
  [21, "Kareem Haddadin", "Monthly design support", 600],
];
const monthlyInvoices: [number, string, string, number[]][] = [
  [9, "Jasmine Bakery", "Menu design", [320, 0, 280, 0, 350, 0]],
  [14, "Salma Nasser", "Landing page", [620, 540, 0, 700, 0, 580]],
  [19, "Petra Travel Co.", "Brochure design", [480, 650, 520, 0, 690, 450]],
  [25, "Kareem Haddadin", "Monthly design support", [600]],
];

const REPEATS = Array.from({ length: 12 }, (_, i) => i + 1);
const inMonth = (amounts: number[], month: number) => amounts[(month - 1) % amounts.length] ?? 0;
/** The charts go back to the first day of this month, 11 months ago. Nothing is older than that. */
const daysCovered = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return Math.floor((now.getTime() - first.getTime()) / 86_400_000);
};
const accountFor = (name: string) => {
  const person = samplePeople.find((p) => p.name === name);
  return { bank: person?.bank, last4: person?.last4 };
};

const paymentId = (ago: number, number: number) => `s-${ago}-${number}`;

/** Every paid sample invoice, newest first. The invoices and the payments are both made from this. */
const paid = () =>
  [
    ...paidInvoices,
    ...REPEATS.flatMap((month) =>
      monthlyInvoices.map(
        ([ago, client, work, amounts]) =>
          [month * 30 + ago, client, work, inMonth(amounts, month)] as const,
      ),
    ),
  ]
    .filter(([ago, , , amount]) => amount > 0 && ago <= daysCovered())
    .sort((a, b) => a[0] - b[0])
    .map(([ago, client, work, amount], i) => ({ ago, client, work, amount, number: 1040 - i }));

/** A year of payments, newest first. Every total and chart in the app is added up from these. */
export const sampleTransactions = (): Txn[] => {
  const rows: { ago: number; txn: Omit<Txn, "id" | "day">; id?: string }[] = [
    ...cardPayments.map(([ago, merchant, category, cardId, amount]) => ({
      ago,
      txn: { merchant, category, cardId, amount: -amount },
    })),
    {
      ago: 0,
      txn: {
        merchant: "Petra Travel Co.",
        category: "CliQ transfer",
        amount: 750,
        ...accountFor("Petra Travel Co."),
      },
    },
    ...paid().map(({ ago, client, amount, number }) => ({
      ago,
      txn: {
        merchant: client,
        category: "CliQ transfer",
        amount,
        ...accountFor(client),
      },
      id: paymentId(ago, number),
    })),
    ...REPEATS.flatMap((month) =>
      monthlyPayments.map(([ago, merchant, category, cardId, amounts]) => ({
        ago: month * 30 + ago,
        txn: {
          merchant,
          category,
          amount: -inMonth(amounts, month),
          ...(cardId ? { cardId } : accountFor(merchant)),
        },
      })),
    ),
  ];
  return rows
    .filter(({ ago, txn }) => txn.amount !== 0 && ago <= daysCovered())
    .sort((a, b) => a.ago - b.ago)
    .map(({ ago, txn, id }) => ({
      ...txn,
      id: id ?? `s-${ago}-${txn.merchant}`,
      day: dayKey(-ago),
    }));
};

export type Invoice = {
  id: string;
  /** Given when it is sent, and never used again. A draft has none. */
  number?: number | undefined;
  client: string;
  work: string;
  amount: number;
  /** Like "2026-12-25". On a draft it moves until the day it is sent. */
  due: string;
  /** The days to pay, counted from the day it is sent. */
  days?: number | undefined;
  /** Shared with the client. Until then it is a draft. */
  sent?: boolean | undefined;
  sentOn?: string | undefined;
  /** The day it was cancelled. */
  cancelled?: string | undefined;
  /** What paid it. One payment can pay a part of it, or more than one invoice. */
  payments: { txnId: string; amount: number }[];
};

export const sampleInvoices = (): Invoice[] => [
  {
    id: "d1",
    client: "Kareem Haddadin",
    work: "Monthly design support",
    amount: 600,
    due: dayKey(14),
    days: 14,
    payments: [],
  },
  {
    id: "i1043",
    number: 1043,
    client: "Jasmine Bakery",
    work: "Social media kit",
    amount: 280,
    due: dayKey(14),
    sent: true,
    sentOn: dayKey(),
    payments: [],
  },
  {
    id: "i1042",
    number: 1042,
    client: "Omar Khalil",
    work: "Website design, first half",
    amount: 450,
    due: dayKey(7),
    sent: true,
    sentOn: dayKey(-7),
    payments: [],
  },
  {
    id: "i1041",
    number: 1041,
    client: "Petra Travel Co.",
    work: "Logo and brand guide",
    amount: 550,
    due: dayKey(-6),
    sent: true,
    sentOn: dayKey(-20),
    payments: [],
  },
  ...paid().map(({ ago, client, work, amount, number }) => ({
    id: `i${number}`,
    number,
    client,
    work,
    amount,
    due: dayKey(5 - ago),
    sent: true,
    sentOn: dayKey(-9 - ago),
    payments: [{ txnId: paymentId(ago, number), amount }],
  })),
];

export const sampleCards = [
  {
    id: "c1",
    label: "Business card",
    last4: "4821",
    expiry: "08/29",
    network: "VISA",
    limit: 1500,
    frozen: false,
  },
  {
    id: "c2",
    label: "Online card",
    last4: "9034",
    expiry: "01/28",
    network: "MC",
    limit: 200,
    frozen: false,
  },
  {
    id: "c3",
    label: "Travel card",
    last4: "5517",
    expiry: "11/28",
    network: "VISA",
    limit: 500,
    frozen: true,
  },
];

/** What a transfer can be for. It becomes the type of the payment. */
export const purposes = [
  "Supplies",
  "Salary",
  "Rent",
  "Services",
  "Bills",
  "Travel",
  "Family",
  "Other",
] as const;
export type Purpose = (typeof purposes)[number];

export type Person = {
  id: string;
  name: string;
  /** Or "CliQ" when the money goes to a CliQ name. Empty for a client whose account isn't known. */
  bank: string;
  /** The end of the account number, or the whole CliQ name. */
  last4: string;
  kind?: "person" | "business" | undefined;
  phone?: string | undefined;
  email?: string | undefined;
  /** Picked for them when money is sent. */
  purpose?: Purpose | undefined;
};

/** Banks and wallets to choose from. */
export const banks = [
  "Arab Bank",
  "Bank al Etihad",
  "Bank of Jordan",
  "Cairo Amman Bank",
  "Capital Bank",
  "Housing Bank",
  "Jordan Ahli Bank",
  "Jordan Islamic Bank",
  "Jordan Kuwait Bank",
  "Orange Money",
  "Wared",
  "Zain Cash",
];

export const samplePeople: Person[] = [
  { id: "p1", name: "Omar Khalil", bank: "Arab Bank", last4: "2210" },
  { id: "p2", name: "Lina Mansour", bank: "Bank al Etihad", last4: "8873" },
  { id: "p3", name: "Yazan Odeh", bank: "Wared", last4: "1145" },
  { id: "p4", name: "Dina Saleh", bank: "Housing Bank", last4: "6402" },
  { id: "p5", name: "Tareq Zoubi", bank: "Zain Cash", last4: "3391" },
  { id: "p6", name: "Hala Qasem", bank: "Orange Money", last4: "7728" },
  {
    id: "p7",
    name: "Petra Travel Co.",
    bank: "Cairo Amman Bank",
    last4: "7315",
    kind: "business",
    purpose: "Travel",
  },
  { id: "p8", name: "Salma Nasser", bank: "Arab Bank", last4: "4417" },
  { id: "p9", name: "Kareem Haddadin", bank: "Wared", last4: "8830" },
  {
    id: "p10",
    name: "Jasmine Bakery",
    bank: "Jordan Kuwait Bank",
    last4: "5561",
    kind: "business",
    purpose: "Supplies",
  },
];

export const openingBalance = 8420.5;
