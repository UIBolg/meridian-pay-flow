import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { MoneyInIcon, MoneyOutIcon, WalletIcon } from "@/components/icons";
import { Initials, PageTitle, Panel, Section } from "@/components/kit";
import { cn } from "@/lib/utils";
import { categories, monthly, money, transactions } from "@/lib/mock-data";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — Central Bank" },
      {
        name: "description",
        content:
          "Spending trends, category breakdown, and top merchants for your Central Bank account.",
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
  const [range, setRange] = useState<(typeof ranges)[number]["count"]>(6);

  const [month, setMonth] = useState<string | null>(null);

  const data = useMemo(() => monthly.slice(-range), [range]);
  const totalSpent = data.reduce((a, b) => a + b.spent, 0);
  const totalIncome = data.reduce((a, b) => a + b.income, 0);
  const net = totalIncome - totalSpent;
  const max = Math.max(...data.map((m) => Math.max(m.spent, m.income)));
  const picked = data.find((m) => m.month === month);
  const categoryTotal = categories.reduce((a, c) => a + c.amount, 0);

  const topMerchants = useMemo(() => {
    const byMerchant = new Map<string, { merchant: string; initials: string; total: number }>();
    for (const t of transactions) {
      if (t.amount >= 0) continue;
      const entry = byMerchant.get(t.merchant) ?? {
        merchant: t.merchant,
        initials: t.initials,
        total: 0,
      };
      entry.total += Math.abs(t.amount);
      byMerchant.set(t.merchant, entry);
    }
    return [...byMerchant.values()].sort((a, b) => b.total - a.total).slice(0, 5);
  }, []);

  return (
    <div className="space-y-5">
      <PageTitle title="Analytics" detail="How money has moved through your account" />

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
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-2xl bg-card p-4 shadow-card">
          <span className="grid size-10 place-items-center rounded-full bg-destructive-soft text-destructive">
            <MoneyOutIcon />
          </span>
          <p className="mt-3 text-xs font-semibold text-muted-foreground">Total spent</p>
          <p className="mt-1 whitespace-nowrap text-base font-bold tabular-nums min-[360px]:text-xl">
            {money(totalSpent)}
          </p>
        </section>
        <section className="rounded-2xl bg-card p-4 shadow-card">
          <span className="grid size-10 place-items-center rounded-full bg-success-soft text-success">
            <MoneyInIcon />
          </span>
          <p className="mt-3 text-xs font-semibold text-muted-foreground">Total income</p>
          <p className="mt-1 whitespace-nowrap text-base font-bold tabular-nums min-[360px]:text-xl">
            {money(totalIncome)}
          </p>
        </section>
        <Panel className="col-span-2">
          <span className="grid size-10 place-items-center rounded-full bg-primary-soft">
            <WalletIcon />
          </span>
          <p className="mt-4 text-xs font-semibold text-primary-muted">Net change</p>
          <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
            {net >= 0 ? "+" : "−"}
            {money(Math.abs(net))}
          </p>
        </Panel>
      </div>

      <Section title="Income and spending" aside={picked ? picked.month : "Tap a month"}>
        <div
          aria-live="polite"
          className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold tabular-nums"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-success" /> Income
            {picked && ` ${money(picked.income)}`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-accent" /> Spent
            {picked && ` ${money(picked.spent)}`}
          </span>
        </div>
        <div className={cn("mt-5 flex h-48", range === 12 && "max-[359px]:-mx-5")}>
          {data.map((m) => {
            const on = m.month === month;
            return (
              <button
                key={m.month}
                aria-label={`${m.month}, income ${money(m.income)}, spent ${money(m.spent)}`}
                aria-pressed={on}
                onClick={() => setMonth(on ? null : m.month)}
                className="flex min-w-0 flex-1 flex-col items-center gap-2"
              >
                <span className="flex w-full flex-1 items-end gap-0.5 px-[12%]">
                  <span
                    className={cn(
                      "w-full rounded-t-md transition-colors duration-150",
                      on ? "bg-success" : "bg-success/25",
                    )}
                    style={{ height: `${(m.income / max) * 100}%` }}
                  />
                  <span
                    className={cn(
                      "w-full rounded-t-md transition-colors duration-150",
                      on ? "bg-accent" : "bg-accent/25",
                    )}
                    style={{ height: `${(m.spent / max) * 100}%` }}
                  />
                </span>
                <span
                  className={cn("text-xs", on ? "font-bold text-accent" : "text-muted-foreground")}
                >
                  {range === 12 ? m.month[0] : m.month}
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Spending by category">
        <ul className="mt-4 space-y-4">
          {[...categories]
            .sort((a, b) => b.amount - a.amount)
            .map((c) => {
              const pct = Math.round((c.amount / categoryTotal) * 100);
              return (
                <li key={c.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{c.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {money(c.amount)} · {pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
        </ul>
      </Section>

      <Section title="Top merchants">
        <ul className="mt-2 divide-y divide-border">
          {topMerchants.map((m) => (
            <li key={m.merchant} className="flex items-center gap-3 py-3">
              <Initials>{m.initials}</Initials>
              <p className="min-w-0 flex-1 truncate text-sm font-semibold">{m.merchant}</p>
              <p className="text-sm font-bold tabular-nums">{money(m.total)}</p>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
