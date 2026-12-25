import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { ShareIcon } from "@/components/icons";
import {
  BackTitle,
  Choices,
  DetailRow,
  Details,
  Panel,
  SearchField,
  TxnRow,
} from "@/components/kit";
import { useAccount } from "@/lib/account";
import { money, type Txn } from "@/lib/mock-data";
import { useBackButton } from "@/lib/native";
import { shareReceipt } from "@/lib/share";

export const Route = createFileRoute("/payments")({
  validateSearch: (search: Record<string, unknown>): { id?: string | undefined } =>
    typeof search["id"] === "string" ? { id: search["id"] } : {},
  head: () => ({ meta: [{ title: "Payments — Wared" }] }),
  component: PaymentsPage,
});

const filters = [
  { label: "All", value: "all" },
  { label: "Money in", value: "in" },
  { label: "Money out", value: "out" },
] as const;

function PaymentsPage() {
  const { transactions } = useAccount();
  const { id } = Route.useSearch();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const open = transactions.find((t) => t.id === id);
  // Opened from Home, Cards or an invoice: go back there, not to the list.
  const back = () =>
    router.history.canGoBack() ? router.history.back() : void router.navigate({ to: "/" });
  useBackButton(back, true);

  if (open) return <Payment txn={open} onBack={back} />;

  const search = query.trim().toLowerCase();
  const list = transactions.filter(
    (t) =>
      (filter === "all" || (filter === "in") === t.amount > 0) &&
      [t.merchant, t.category, t.note, t.when, money(Math.abs(t.amount)), Math.abs(t.amount)]
        .join(" ")
        .toLowerCase()
        .includes(search),
  );

  return (
    <div>
      <BackTitle title="Payments" onBack={back} />
      <div className="mt-4 space-y-3">
        <SearchField
          value={query}
          onChange={setQuery}
          label="Search payments"
          placeholder="Search name, amount or invoice"
        />
        <Choices options={filters} value={filter} onChange={setFilter} />
      </div>
      <ul className="mt-5 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((t) => (
          <TxnRow key={t.id} txn={t} />
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">No payments found.</li>
        )}
      </ul>
    </div>
  );
}

function Payment({ txn, onBack }: { txn: Txn; onBack: () => void }) {
  const { cards } = useAccount();
  const incoming = txn.amount > 0;
  const card = cards.find((c) => c.id === txn.cardId);

  return (
    <div data-focus-flow>
      <BackTitle title="Payment" onBack={onBack} />
      <Panel className="mt-4 py-7 text-center">
        <p className="text-sm text-primary-muted">{incoming ? "Received from" : "Paid to"}</p>
        <p className="mt-1 truncate text-base font-bold">{txn.merchant}</p>
        <p className="mt-3 text-4xl font-bold tabular-nums tracking-tight">
          {incoming ? "+" : "−"}
          {money(Math.abs(txn.amount))}
        </p>
      </Panel>
      <Details>
        <DetailRow label="Date">{txn.when}</DetailRow>
        <DetailRow label="Type">{txn.category}</DetailRow>
        {card && <DetailRow label="Card">{`${card.label} •••• ${card.last4}`}</DetailRow>}
        {txn.account && (
          <DetailRow label={incoming ? "From account" : "To account"}>{txn.account}</DetailRow>
        )}
        {txn.note && <DetailRow label="Note">{txn.note}</DetailRow>}
      </Details>
      <button onClick={() => void shareReceipt(txn)} className="btn-quiet mt-5">
        <ShareIcon /> Share receipt
      </button>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Your balance is never on the receipt.
      </p>
    </div>
  );
}
