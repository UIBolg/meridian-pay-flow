import { dayKey } from "@/lib/i18n";
import type { User } from "@/lib/user";

/** The account holder in the sample data. */
export const sampleUser: User = {
  id: "sample",
  name: "Rana Haddad",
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
  /** Set when this money paid an invoice. */
  invoiceNumber?: number;
  /** Made in the app, so it is added on top of the sample charts. */
  added?: boolean;
};

export const sampleTransactions = (): Txn[] => [
  {
    id: "t1",
    merchant: "Carrefour",
    category: "Groceries",
    amount: -42.35,
    day: dayKey(),
    cardId: "c1",
  },
  {
    id: "t2",
    merchant: "Petra Travel Co.",
    category: "CliQ transfer",
    amount: 750,
    day: dayKey(),
    bank: "Cairo Amman Bank",
    last4: "7315",
  },
  {
    id: "t3",
    merchant: "Careem",
    category: "Transport",
    amount: -4.25,
    day: dayKey(-1),
    cardId: "c3",
  },
  {
    id: "t4",
    merchant: "Figma",
    category: "Subscriptions",
    amount: -10.65,
    day: dayKey(-1),
    cardId: "c2",
  },
  {
    id: "t5",
    merchant: "Blue Fig",
    category: "Dining",
    amount: -6.5,
    day: dayKey(-2),
    cardId: "c1",
  },
  {
    id: "t6",
    merchant: "Royal Jordanian",
    category: "Travel",
    amount: -186.4,
    day: dayKey(-3),
    cardId: "c3",
  },
  {
    id: "t7",
    merchant: "Salma Nasser",
    category: "Invoice",
    amount: 620,
    day: dayKey(-4),
    bank: "Arab Bank",
    last4: "4417",
    invoiceNumber: 1040,
  },
  {
    id: "t8",
    merchant: "Omar Khalil",
    category: "Services",
    amount: -120,
    day: dayKey(-32),
    bank: "Arab Bank",
    last4: "2210",
  },
  {
    id: "t9",
    merchant: "Lina Mansour",
    category: "Supplies",
    amount: -65.5,
    day: dayKey(-36),
    bank: "Bank al Etihad",
    last4: "8873",
  },
];

export type Invoice = {
  id: string;
  number: number;
  client: string;
  work: string;
  amount: number;
  /** Like "2026-12-25". */
  due: string;
  /** Shared with the client. */
  sent?: boolean;
  /** The payment that settled it. Missing until it is paid. */
  txnId?: string;
};

export const sampleInvoices = (): Invoice[] => [
  {
    id: "i1043",
    number: 1043,
    client: "Jasmine Bakery",
    work: "Social media kit",
    amount: 280,
    due: dayKey(14),
    sent: true,
  },
  {
    id: "i1042",
    number: 1042,
    client: "Omar Khalil",
    work: "Website design, first half",
    amount: 450,
    due: dayKey(7),
    sent: true,
  },
  {
    id: "i1041",
    number: 1041,
    client: "Petra Travel Co.",
    work: "Logo and brand guide",
    amount: 550,
    due: dayKey(-6),
    sent: true,
  },
  {
    id: "i1040",
    number: 1040,
    client: "Salma Nasser",
    work: "Landing page",
    amount: 620,
    due: dayKey(1),
    sent: true,
    txnId: "t7",
  },
];

/** Outgoing money per day for the last seven days, today last. */
export const weeklySpending = [38.5, 61.2, 24, 186.4, 22.75, 31.4, 42.35];

/** The last twelve months, this month last. */
export const monthlyTotals = [
  { spent: 780, income: 1650 },
  { spent: 710, income: 1650 },
  { spent: 990, income: 1900 },
  { spent: 845, income: 1700 },
  { spent: 1050, income: 2100 },
  { spent: 895, income: 1650 },
  { spent: 740, income: 1800 },
  { spent: 1120, income: 2250 },
  { spent: 940, income: 1700 },
  { spent: 1010, income: 1950 },
  { spent: 830, income: 1700 },
  { spent: 1165, income: 2480 },
];

/** Share of card spending, in percent. Adds up to 100. */
export const categories = [
  { name: "Groceries", share: 31 },
  { name: "Travel", share: 26 },
  { name: "Dining", share: 21 },
  { name: "Transport", share: 14 },
  { name: "Subscriptions", share: 8 },
];

export const sampleCards = [
  {
    id: "c1",
    label: "Business card",
    last4: "4821",
    expiry: "08/29",
    network: "VISA",
    limit: 1500,
    spent: 612.4,
    frozen: false,
  },
  {
    id: "c2",
    label: "Online card",
    last4: "9034",
    expiry: "01/28",
    network: "MC",
    limit: 200,
    spent: 94.65,
    frozen: false,
  },
  {
    id: "c3",
    label: "Travel card",
    last4: "5517",
    expiry: "11/28",
    network: "VISA",
    limit: 500,
    spent: 457.9,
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
  /** Or "CliQ" when the money goes to a CliQ name. */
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
