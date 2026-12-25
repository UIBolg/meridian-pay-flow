import { useSyncExternalStore } from "react";
import {
  balance as openingBalance,
  cards as openingCards,
  transactions as openingTransactions,
  type Person,
  type Txn,
} from "@/lib/mock-data";

type Card = (typeof openingCards)[number];
type Account = { balance: number; transactions: Txn[]; cards: Card[] };

const opening: Account = {
  balance: openingBalance,
  transactions: openingTransactions,
  cards: openingCards,
};
let account = opening;
const listeners = new Set<() => void>();

const toCents = (value: number) => Math.round(value * 100);

function update(next: Partial<Account>) {
  account = { ...account, ...next };
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Live account data. Kept in memory, so reloading the page restores the demo. */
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
  update({
    balance: (toCents(account.balance) - toCents(amount)) / 100,
    transactions: [sent, ...account.transactions],
  });
}

export function setFrozen(cardId: string, frozen: boolean) {
  update({ cards: account.cards.map((c) => (c.id === cardId ? { ...c, frozen } : c)) });
}

export const limitUsed = (card: Card) => Math.min(100, Math.round((card.spent / card.limit) * 100));
