import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AnalyticsIcon, MoneyInIcon, MoneyOutIcon, WalletIcon } from "@/components/icons";
import { BigMoney, EmptyState, PageTitle, Panel, Section, TxnIcon } from "@/components/kit";
import { groupsOf, inMonths, monthsOf, topPlaces, useAccount } from "@/lib/account";
import { formatDate, isArabic, money, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — Wared" },
      {
        name: "description",
        content: "Spending trends, category breakdown, and top merchants for your Wared account.",
      },
    ],
  }),
  component: AnalyticsPage,
});

const ranges = [
  { label: "6 months", count: 6 },
  { label: "12 months", count: 12 },
] as const;

function AnalyticsPage() {
  const { transactions } = useAccount();
  const router = useRouter();
  const [range, setRange] = useState<(typeof ranges)[number]["count"]>(6);

  const [month, setMonth] = useState<string | null>(null);

  const data = useMemo(() => monthsOf(transactions, range), [transactions, range]);
  const groups = useMemo(() => groupsOf(inMonths(transactions, data)), [transactions, data]);
  const topMerchants = useMemo(() => topPlaces(inMonths(transactions, data)), [transactions, data]);
  const arabic = isArabic();
  const monthName = (date: Date) => formatDate(date, { month: "long" });
  // Arabic month names are too long for a bar, so the chart uses month numbers there.
  const shortMonth = (date: Date) =>
    arabic
      ? String(date.getMonth() + 1)
      : formatDate(date, { month: range === 12 ? "narrow" : "short" });
  const totalSpent = data.reduce((a, b) => a + b.spent, 0);
  const totalIncome = data.reduce((a, b) => a + b.income, 0);
  const net = totalIncome - totalSpent;
  const max = Math.max(...data.map((m) => Math.max(m.spent, m.income))) || 1;
  const picked = data.find((m) => m.key === month);

  if (transactions.length === 0)
    return (
      <div className="flow gap-5">
        <PageTitle title={t("Analytics")} detail={t("What you earned and what you spent")} />
        <EmptyState
          icon={<AnalyticsIcon className="size-7" />}
          title={t("Nothing to count yet")}
          detail={t("After your first payment, you see each month's income and spending here.")}
          action={t("New invoice")}
          onAction={() => void router.navigate({ to: "/invoices", search: { id: "new" } })}
        />
      </div>
    );

  return (
    <div className="space-y-5">
      <PageTitle title={t("Analytics")} detail={t("What you earned and what you spent")} />

      <div className="flex rounded-xl bg-border p-1">
        {ranges.map((r) => (
          <button
            key={r.count}
            aria-pressed={range === r.count}
            onClick={() => setRange(r.count)}
            className={cn(
              "press h-11 flex-1 rounded-lg text-sm font-semibold",
              range === r.count ? "bg-card" : "text-muted-foreground",
            )}
          >
            {t(r.label)}
          </button>
        ))}
      </div>

      {/* Two columns, or one when the text is large. */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(max(8em,40%),1fr))] gap-3">
        <section className="rounded-2xl bg-card p-4 shadow-card">
          <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-accent">
            <MoneyOutIcon />
          </span>
          <p className="mt-3 text-sm font-semibold text-muted-foreground">{t("Total spent")}</p>
          <p className="mt-1 whitespace-nowrap text-sm font-bold tabular-nums min-[360px]:text-xl">
            {money(totalSpent)}
          </p>
        </section>
        <section className="rounded-2xl bg-card p-4 shadow-card">
          <span className="grid size-10 place-items-center rounded-full bg-success-soft text-success">
            <MoneyInIcon />
          </span>
          <p className="mt-3 text-sm font-semibold text-muted-foreground">{t("Total income")}</p>
          <p className="mt-1 whitespace-nowrap text-sm font-bold tabular-nums min-[360px]:text-xl">
            {money(totalIncome)}
          </p>
        </section>
        <Panel className="col-span-full">
          <span className="grid size-10 place-items-center rounded-full bg-primary-soft">
            <WalletIcon />
          </span>
          <p className="mt-4 text-sm font-semibold text-primary-muted">{t("Difference")}</p>
          <BigMoney value={net} sign className="mt-1 text-2xl max-[359px]:text-2xl" />
        </Panel>
      </div>

      <Section
        title={t("Income and spending")}
        aside={picked ? monthName(picked.date) : t("Tap a month")}
      >
        <div
          aria-live="polite"
          className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold tabular-nums"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-success" /> {t("Income")}
            {picked && ` ${money(picked.income)}`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-accent" /> {t("Spent")}
            {picked && ` ${money(picked.spent)}`}
          </span>
        </div>
        <div className={cn("mt-5 flex h-48", range === 12 && "max-[359px]:-mx-5")}>
          {data.map((m) => {
            const on = m.key === month;
            return (
              <button
                key={m.key}
                aria-pressed={on}
                onClick={() => setMonth(on ? null : m.key)}
                className="relative flex min-w-0 flex-1 flex-col items-center gap-2"
              >
                <span className="sr-only">
                  {t("{month}, income {income}, spent {spent}", {
                    month: monthName(m.date),
                    income: money(m.income),
                    spent: money(m.spent),
                  })}
                </span>
                <span className="flex w-full flex-1 items-end gap-0.5 px-[12%]">
                  <span
                    className={cn(
                      "w-full rounded-t-md transition-colors duration-150",
                      on ? "bg-success" : "bg-success/65",
                    )}
                    style={{ height: `${(m.income / max) * 100}%` }}
                  />
                  <span
                    className={cn(
                      "w-full rounded-t-md transition-colors duration-150",
                      on ? "bg-accent" : "bg-accent/55",
                    )}
                    style={{ height: `${(m.spent / max) * 100}%` }}
                  />
                </span>
                <span
                  aria-hidden="true"
                  className={cn("text-xs", on ? "font-bold text-accent" : "text-muted-foreground")}
                >
                  {shortMonth(m.date)}
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      {groups.length > 0 && (
        <Section title={t("Spending by category")}>
          <ul className="mt-4 space-y-4">
            {groups.map((c) => (
              <li key={c.name}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{t(c.name)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {money(c.amount)} · {c.percent}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${c.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {topMerchants.length > 0 && (
        <Section title={t("Where you spend most")}>
          <ul className="mt-2 divide-y divide-border">
            {topMerchants.map((m) => (
              <li key={m.name} className="flex items-center gap-3 py-3">
                <TxnIcon txn={{ amount: -m.amount, category: m.category, cardId: "card" }} />
                <p className="min-w-0 flex-1 break-words text-base font-semibold">{t(m.name)}</p>
                <p className="text-base font-bold tabular-nums">{money(m.amount)}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
