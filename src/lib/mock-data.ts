export type Txn = {
  id: string;
  merchant: string;
  category: string;
  amount: number;
  when: string;
  initials: string;
  /** Missing for account transfers, which don't use a card. */
  cardId?: string;
  /** The other side's bank account, for transfers. */
  account?: string | undefined;
  note?: string | undefined;
  /** Set when this money paid an invoice. */
  invoiceId?: string;
};

export const transactions: Txn[] = [
  {
    id: "t1",
    merchant: "Whole Foods Market",
    category: "Groceries",
    amount: -128.42,
    when: "Today",
    initials: "WF",
    cardId: "c1",
  },
  {
    id: "t2",
    merchant: "Stripe Payout",
    category: "Income",
    amount: 3250.0,
    when: "Today",
    initials: "ST",
    cardId: "c1",
  },
  {
    id: "t3",
    merchant: "Uber",
    category: "Transport",
    amount: -24.8,
    when: "Yesterday",
    initials: "UB",
    cardId: "c3",
  },
  {
    id: "t4",
    merchant: "Figma",
    category: "Subscriptions",
    amount: -45.0,
    when: "Yesterday",
    initials: "FG",
    cardId: "c2",
  },
  {
    id: "t5",
    merchant: "Blue Bottle Coffee",
    category: "Dining",
    amount: -8.75,
    when: "Mar 12",
    initials: "BB",
    cardId: "c1",
  },
  {
    id: "t6",
    merchant: "Delta Air Lines",
    category: "Travel",
    amount: -412.3,
    when: "Mar 11",
    initials: "DL",
    cardId: "c3",
  },
  {
    id: "t7",
    merchant: "Elena Vasquez",
    category: "Invoice 1040",
    amount: 2600.0,
    when: "Mar 10",
    initials: "EV",
    account: "BofA •••• 4417",
    invoiceId: "i1040",
  },
];

export type Invoice = {
  id: string;
  number: number;
  client: string;
  initials: string;
  work: string;
  amount: number;
  due: string;
  status: "unpaid" | "late" | "paid";
  /** The payment that settled it. */
  txnId?: string | undefined;
};

export const invoices: Invoice[] = [
  {
    id: "i1043",
    number: 1043,
    client: "Harper Studios",
    initials: "HS",
    work: "Social media kit",
    amount: 900,
    due: "Mar 27",
    status: "unpaid",
  },
  {
    id: "i1042",
    number: 1042,
    client: "Maya Chen",
    initials: "MC",
    work: "Website design, first half",
    amount: 1400,
    due: "Mar 20",
    status: "unpaid",
  },
  {
    id: "i1041",
    number: 1041,
    client: "Northwind Studio LLC",
    initials: "NS",
    work: "Logo and brand guide",
    amount: 1850,
    due: "Mar 7",
    status: "late",
  },
  {
    id: "i1040",
    number: 1040,
    client: "Elena Vasquez",
    initials: "EV",
    work: "Landing page",
    amount: 2600,
    due: "Mar 14",
    status: "paid",
    txnId: "t7",
  },
];

/** Due dates offered for a new invoice. The sample data is set on March 13. */
export const dueDates = [
  { label: "7 days", date: "Mar 20" },
  { label: "14 days", date: "Mar 27" },
  { label: "30 days", date: "Apr 12" },
];

export const weekly = [
  { day: "Mon", amount: 182 },
  { day: "Tue", amount: 96 },
  { day: "Wed", amount: 244 },
  { day: "Thu", amount: 138 },
  { day: "Fri", amount: 312 },
  { day: "Sat", amount: 208 },
  { day: "Sun", amount: 74 },
];

/** Share of spending, in percent. Adds up to 100. */
export const categories = [
  { name: "Groceries", share: 31 },
  { name: "Travel", share: 26 },
  { name: "Dining", share: 21 },
  { name: "Transport", share: 14 },
  { name: "Subscriptions", share: 8 },
];

export const cards = [
  {
    id: "c1",
    label: "Business Debit",
    last4: "4821",
    holder: "Alex Moreau",
    expiry: "08/29",
    network: "VISA",
    limit: 5000,
    spent: 1892.4,
    frozen: false,
  },
  {
    id: "c2",
    label: "Virtual · Subscriptions",
    last4: "9034",
    holder: "Alex Moreau",
    expiry: "01/28",
    network: "MC",
    limit: 500,
    spent: 312.0,
    frozen: false,
  },
  {
    id: "c3",
    label: "Travel Card",
    last4: "5517",
    holder: "Alex Moreau",
    expiry: "11/27",
    network: "AMEX",
    limit: 3000,
    spent: 2740.6,
    frozen: true,
  },
];

export type Person = { id: string; name: string; bank: string; last4: string; initials: string };

export const accountOf = (p: Person) => `${p.bank} •••• ${p.last4}`;

export const recentRecipients: Person[] = [
  { id: "p1", name: "Maya Chen", bank: "Chase", last4: "2210", initials: "MC" },
  { id: "p2", name: "Daniel Ortiz", bank: "Wells Fargo", last4: "8873", initials: "DO" },
  { id: "p3", name: "Priya Raman", bank: "Wared", last4: "1145", initials: "PR" },
  { id: "p4", name: "Tom Whitaker", bank: "Citi", last4: "6402", initials: "TW" },
  { id: "p5", name: "Sofia Lindqvist", bank: "Revolut", last4: "3391", initials: "SL" },
  { id: "p6", name: "Jamal Baptiste", bank: "Amex", last4: "7728", initials: "JB" },
];

export const allRecipients: Person[] = [
  ...recentRecipients,
  { id: "p7", name: "Northwind Studio LLC", bank: "Mercury", last4: "0092", initials: "NS" },
  { id: "p8", name: "Elena Vasquez", bank: "BofA", last4: "4417", initials: "EV" },
  { id: "p9", name: "Kai Nakamura", bank: "Wared", last4: "8830", initials: "KN" },
  { id: "p10", name: "Harper Studios", bank: "Chase", last4: "5561", initials: "HS" },
];

export const balance = 24582.1;

export const monthly = [
  { month: "Jan", spent: 3120, income: 8400 },
  { month: "Feb", spent: 2840, income: 8400 },
  { month: "Mar", spent: 3960, income: 9150 },
  { month: "Apr", spent: 3380, income: 8400 },
  { month: "May", spent: 4210, income: 9700 },
  { month: "Jun", spent: 3590, income: 8400 },
  { month: "Jul", spent: 2970, income: 8900 },
  { month: "Aug", spent: 4480, income: 10200 },
  { month: "Sep", spent: 3760, income: 8400 },
  { month: "Oct", spent: 4050, income: 9150 },
  { month: "Nov", spent: 3330, income: 8400 },
  { month: "Dec", spent: 4670, income: 11600 },
];

export const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
