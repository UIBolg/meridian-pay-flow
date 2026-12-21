import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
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

  const data = useMemo(() => monthly.slice(-range), [range]);
  const totalSpent = data.reduce((a, b) => a + b.spent, 0);
  const totalIncome = data.reduce((a, b) => a + b.income, 0);
  const net = totalIncome - totalSpent;
  const max = Math.max(...data.map((m) => Math.max(m.spent, m.income)));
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
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            How money has moved through your account
          </p>
        </div>
        <div className="flex gap-1 rounded-xl bg-secondary p-1">
          {ranges.map((r) => (
            <button
              key={r.count}
              onClick={() => setRange(r.count)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-150",
                range === r.count
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-2xl bg-card p-4 shadow-card">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <ArrowUpRight className="size-4" />
          </span>
          <p className="mt-3 text-xs font-semibold text-muted-foreground">Total spent</p>
          <p className="mt-1 whitespace-nowrap text-base font-extrabold tabular-nums min-[360px]:text-xl">
            {money(totalSpent)}
          </p>
        </section>
        <section className="rounded-2xl bg-card p-4 shadow-card">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-success/10 text-success">
            <ArrowDownLeft className="size-4" />
          </span>
          <p className="mt-3 text-xs font-semibold text-muted-foreground">Total income</p>
          <p className="mt-1 whitespace-nowrap text-base font-extrabold tabular-nums min-[360px]:text-xl">
            {money(totalIncome)}
          </p>
        </section>
        <section className="col-span-2 rounded-2xl bg-card p-5 shadow-card">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Wallet className="size-4" />
          </span>
          <p className="mt-4 text-xs font-semibold text-muted-foreground">Net change</p>
          <p
            className={cn(
              "mt-1 text-2xl font-extrabold",
              net >= 0 ? "text-success" : "text-destructive",
            )}
          >
            {net >= 0 ? "+" : "−"}
            {money(Math.abs(net))}
          </p>
        </section>
      </div>

      <section className="rounded-2xl bg-card p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Income vs. spending</h2>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-success" /> Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-accent" /> Spent
            </span>
          </div>
        </div>
        <div className="mt-6 flex h-48 gap-3">
          {data.map((m) => (
            <div key={m.month} className="group flex flex-1 flex-col items-center gap-2">
              <div className="flex w-full flex-1 items-end gap-1">
                <div
                  className="w-full rounded-t-md bg-success/25 transition-all duration-200 group-hover:bg-success"
                  style={{ height: `${(m.income / max) * 100}%` }}
                  title={`${m.month} income: ${money(m.income)}`}
                />
                <div
                  className="w-full rounded-t-md bg-accent/25 transition-all duration-200 group-hover:bg-accent"
                  style={{ height: `${(m.spent / max) * 100}%` }}
                  title={`${m.month} spent: ${money(m.spent)}`}
                />
              </div>
              <span className="text-[11px] text-muted-foreground">{m.month}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-5">
        <section className="rounded-2xl bg-card p-6 shadow-card">
          <h2 className="text-sm font-bold">Spending by category</h2>
          <div className="mt-5 space-y-4">
            {categories.map((c) => {
              const pct = Math.round((c.amount / categoryTotal) * 100);
              return (
                <div key={c.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span className={cn("size-2 rounded-full", c.token)} />
                      {c.name}
                    </span>
                    <span className="text-muted-foreground">
                      {money(c.amount)} · {pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn("h-full rounded-full", c.token)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-card p-6 shadow-card">
          <h2 className="text-sm font-bold">Top merchants</h2>
          <ul className="mt-2 divide-y divide-border">
            {topMerchants.map((m) => (
              <li key={m.merchant} className="flex items-center gap-3 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-muted-foreground">
                  {m.initials}
                </span>
                <p className="min-w-0 flex-1 truncate text-sm font-semibold">{m.merchant}</p>
                <p className="text-sm font-bold tabular-nums">{money(m.total)}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
