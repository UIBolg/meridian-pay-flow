import { useSyncExternalStore } from "react";
import {
  balance as openingBalance,
  transactions as openingTransactions,
  type Person,
  type Txn,
} from "@/lib/mock-data";

type Account = { balance: number; transactions: Txn[] };

const opening: Account = { balance: openingBalance, transactions: openingTransactions };
let account = opening;
const listeners = new Set<() => void>();

const toCents = (value: number) => Math.round(value * 100);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Live balance and transactions. Kept in memory, so reloading the page restores the demo. */
export function useAccount() {
  return useSyncExternalStore(
    subscribe,
    () => account,
    () => opening,
  );
}

export function sendMoney(person: Person, amount: number, note: string) {
  const sent: Txn = {
    id: `sent-${account.transactions.length + 1}`,
    merchant: person.name,
    category: note.trim() ? `Transfer · ${note.trim()}` : "Transfer",
    amount: -amount,
    when: "Today",
    initials: person.initials,
  };
  account = {
    balance: (toCents(account.balance) - toCents(amount)) / 100,
    transactions: [sent, ...account.transactions],
  };
  listeners.forEach((notify) => notify());
}
