import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import {
  ChevronIcon,
  CloseIcon,
  DownloadIcon,
  InvoiceIcon,
  ShareIcon,
  WalletIcon,
} from "@/components/icons";
import {
  BottomBar,
  BackTitle,
  BigMoney,
  Choices,
  DetailRow,
  EmptyState,
  PopUp,
  SearchField,
  TxnIcon,
  TxnRow,
  txnType,
} from "@/components/kit";
import {
  accountOf,
  isOnTheWay,
  isOpen,
  leftOf,
  match,
  matches,
  unmatch,
  unmatched,
  useAccount,
} from "@/lib/account";
import { amountOnly, dayLabel, money, t } from "@/lib/i18n";
import type { Txn } from "@/lib/mock-data";
import { successFeedback, useBackButton } from "@/lib/native";
import { downloadPayments, shareReceipt } from "@/lib/share";
import { toastUndo } from "@/lib/undo";
import { cn } from "@/lib/utils";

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

  if (transactions.length === 0)
    return (
      <div className="flow gap-4">
        <BackTitle title={t("Payments")} onBack={back} />
        <EmptyState
          icon={<WalletIcon className="size-7" />}
          title={t("No payments yet")}
          detail={t("Money you get and money you send will show here.")}
          action={t("See account details")}
          onAction={() => void router.navigate({ to: "/account" })}
        />
      </div>
    );

  const list = transactions.filter(
    (x) =>
      (filter === "all" || (filter === "in") === x.amount > 0) &&
      matches(query, [
        x.merchant,
        x.category,
        ...(x.invoiceNumbers ?? []),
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
            {t(
              query.trim()
                ? "No payments match. Try another name or amount."
                : filter === "in"
                  ? "No money in yet."
                  : "No money out yet.",
            )}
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
      <div className="mt-4 drop-shadow-[0_0_0.75px_rgb(15_23_42/0.35)]">
        <section className="receipt">
          <div className="text-center">
            <TxnIcon txn={txn} className="mx-auto size-14" />
            <p className="mt-4 text-sm text-muted-foreground">
              {t(incoming ? "Received from" : "Paid to")}
            </p>
            <p className="mt-0.5 text-xl font-bold break-words">{t(txn.merchant)}</p>
            <div className={cn("mt-2 flex justify-center", incoming && "text-success")}>
              <BigMoney value={txn.amount} sign />
            </div>
          </div>
          <dl className="mt-6 divide-y divide-border border-t border-border text-base">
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
            {card && (
              <DetailRow label={t("Card")}>{`${t(card.label)} •••• ${card.last4}`}</DetailRow>
            )}
            {txn.bank && txn.last4 && (
              <DetailRow label={t(incoming ? "From account" : "To account")}>
                {accountOf({ bank: txn.bank, last4: txn.last4 })}
              </DetailRow>
            )}
            {txn.note && <DetailRow label={t("Note")}>{txn.note}</DetailRow>}
          </dl>
        </section>
      </div>
      {incoming && <InvoiceMatch txn={txn} />}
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

/** The invoices this money paid, and a way to match what is left of it. */
function InvoiceMatch({ txn }: { txn: Txn }) {
  const { invoices } = useAccount();
  const [choosing, setChoosing] = useState(false);
  const paid = invoices.flatMap((invoice) =>
    invoice.payments.filter((p) => p.txnId === txn.id).map((p) => ({ invoice, amount: p.amount })),
  );
  const left = unmatched(txn, invoices);
  // Invoices for whoever sent the money come first.
  const open = invoices
    .filter(isOpen)
    .sort((a, b) => Number(b.client === txn.merchant) - Number(a.client === txn.merchant));

  return (
    <>
      {paid.length > 0 && (
        <ul className="mt-3 divide-y divide-border rounded-2xl bg-card ps-5 pe-2 shadow-card">
          {paid.map(({ invoice, amount }) => (
            <li key={invoice.id} className="flex items-center gap-1">
              <Link
                to="/invoices"
                search={{ id: invoice.id }}
                className="press flex min-w-0 flex-1 items-center gap-3 py-4 text-sm"
              >
                <span className="min-w-0 flex-1 font-semibold">
                  {t("Invoice {n}", { n: invoice.number ?? "" })}
                </span>
                <span className="font-semibold tabular-nums">{money(amount)}</span>
              </Link>
              <button
                aria-label={t("Remove from invoice {n}", { n: invoice.number ?? "" })}
                onClick={() =>
                  toastUndo(
                    t("Removed from invoice {n}", { n: invoice.number ?? "" }),
                    unmatch(txn.id, invoice.id),
                  )
                }
                className="press grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground"
              >
                <CloseIcon className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {left > 0 && open.length > 0 && (
        <button
          onClick={() => setChoosing(true)}
          className="press mt-3 flex w-full items-center gap-3 rounded-2xl bg-accent-soft px-5 py-4 text-start"
        >
          <InvoiceIcon className="size-5 shrink-0 text-accent" />
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold">{t("Is this for an invoice?")}</span>
            <span className="block text-sm">
              {t("{amount} isn't matched to an invoice", { amount: money(left) })}
            </span>
          </span>
          <ChevronIcon className="size-4" />
        </button>
      )}
      <PopUp
        title={t("Which invoice is it for?")}
        open={choosing}
        onClose={() => setChoosing(false)}
      >
        <p aria-hidden="true" className="px-1 text-xl font-bold">
          {t("Which invoice is it for?")}
        </p>
        <ul className="no-scrollbar mt-3 max-h-[50dvh] divide-y divide-border overflow-y-auto px-1">
          {open.map((invoice) => (
            <li key={invoice.id}>
              <button
                onClick={() => {
                  const undo = match(txn, invoice);
                  setChoosing(false);
                  successFeedback();
                  toastUndo(t("Matched to invoice {n}", { n: invoice.number ?? "" }), undo);
                }}
                className="press flex w-full items-center gap-3 py-3 text-start"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">
                    {t(invoice.client)}
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {invoice.number} · {t("Due {date}", { date: dayLabel(invoice.due) })}
                  </span>
                </span>
                <span className="text-base font-bold tabular-nums">{money(leftOf(invoice))}</span>
              </button>
            </li>
          ))}
        </ul>
        <button onClick={() => setChoosing(false)} className="btn-quiet mt-4">
          {t("Not for an invoice")}
        </button>
      </PopUp>
    </>
  );
}
