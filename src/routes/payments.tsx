import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { DownloadIcon, ShareIcon } from "@/components/icons";
import {
  BottomBar,
  BackTitle,
  BigMoney,
  Choices,
  DetailRow,
  Details,
  Panel,
  SearchField,
  TxnRow,
  txnType,
} from "@/components/kit";
import { accountOf, isOnTheWay, matches, useAccount } from "@/lib/account";
import { amountOnly, dayLabel, t } from "@/lib/i18n";
import type { Txn } from "@/lib/mock-data";
import { useBackButton } from "@/lib/native";
import { downloadPayments, shareReceipt } from "@/lib/share";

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
  const open = transactions.find((x) => x.id === id);
  // Opened from Home, Cards or an invoice: go back there, not to the list.
  const back = () =>
    router.history.canGoBack()
      ? router.history.back({ ignoreBlocker: true })
      : void router.navigate({ to: "/" });
  useBackButton(back, true, { web: false });

  if (open) return <Payment txn={open} onBack={back} />;

  const list = transactions.filter(
    (x) =>
      (filter === "all" || (filter === "in") === x.amount > 0) &&
      matches(query, [
        x.merchant,
        x.category,
        x.invoiceNumber,
        x.note,
        dayLabel(x.day),
        amountOnly(x.amount),
        Math.abs(x.amount),
      ]),
  );

  return (
    <div>
      <BackTitle
        title={t("Payments")}
        onBack={back}
        aside={
          <button
            onClick={() => void downloadPayments(list)}
            disabled={list.length === 0}
            className="press flex h-11 shrink-0 items-center gap-2 rounded-full bg-accent px-4 text-sm font-bold text-accent-foreground disabled:bg-border disabled:text-muted-foreground"
          >
            <DownloadIcon /> {t("Download")}
          </button>
        }
      />
      <div className="mt-4 space-y-3">
        <SearchField
          value={query}
          onChange={setQuery}
          label={t("Search payments")}
          placeholder={t("Search name, amount or invoice")}
        />
        <Choices
          options={filters.map((f) => ({ ...f, label: t(f.label) }))}
          value={filter}
          onChange={setFilter}
        />
      </div>
      <ul className="mt-5 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((x) => (
          <TxnRow key={x.id} txn={x} />
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            {t("No payments match. Try another name or amount.")}
          </li>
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
    <div data-focus-flow className="flow">
      <BackTitle title={t("Payment")} onBack={onBack} />
      <Panel className="mt-4 py-7 text-center">
        <p className="text-sm text-primary-muted">{t(incoming ? "Received from" : "Paid to")}</p>
        <p className="mt-1 truncate text-base font-bold">{t(txn.merchant)}</p>
        <BigMoney value={txn.amount} sign className="mt-3" />
      </Panel>
      <Details>
        <DetailRow label={t("Date")}>{dayLabel(txn.day)}</DetailRow>
        <DetailRow label={t("Type")}>{txnType(txn)}</DetailRow>
        {txn.arrives && (
          <DetailRow label={t("Status")}>
            {isOnTheWay(txn)
              ? t("On the way, by {date}", { date: dayLabel(txn.arrives) })
              : t("Arrived")}
          </DetailRow>
        )}
        {incoming && <DetailRow label={t("Paid with")}>{t("CliQ")}</DetailRow>}
        {card && <DetailRow label={t("Card")}>{`${t(card.label)} •••• ${card.last4}`}</DetailRow>}
        {txn.bank && txn.last4 && (
          <DetailRow label={t(incoming ? "From account" : "To account")}>
            {accountOf({ bank: txn.bank, last4: txn.last4 })}
          </DetailRow>
        )}
        {txn.note && <DetailRow label={t("Note")}>{txn.note}</DetailRow>}
      </Details>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        {t("Your balance is never on the receipt.")}
      </p>
      <BottomBar>
        <button onClick={() => void shareReceipt(txn)} className="btn-quiet">
          <ShareIcon /> {t("Share receipt")}
        </button>
      </BottomBar>
    </div>
  );
}
