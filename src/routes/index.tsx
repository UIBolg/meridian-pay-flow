import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { balance, cards, money, transactions, weekly } from "@/lib/mock-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Central Bank Business Banking" },
      {
        name: "description",
        content:
          "See your Central Bank balance, cards, weekly spending and recent transactions in one clean dashboard.",
      },
      { property: "og:title", content: "Dashboard — Central Bank Business Banking" },
      {
        property: "og:description",
        content: "Balance, cards, spending insights and recent activity at a glance.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [hidden, setHidden] = useState(false);
  const max = Math.max(...weekly.map((w) => w.amount));

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">Good morning, Alex</h1>
          <p className="mt-1 text-sm text-muted-foreground">Thursday, March 13</p>
        </div>
      </div>

      <div className="grid min-w-0 gap-5">
        <section className="gradient-hero relative w-full min-w-0 overflow-hidden rounded-2xl p-6 text-primary-foreground shadow-lift">
          <div className="flex flex-col items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm/6 opacity-70">Total balance</p>
              <div className="mt-1 flex items-center gap-3">
                <span
                  className={cn(
                    "text-4xl font-extrabold tracking-tight transition-all duration-200",
                    hidden && "blur-md select-none",
                  )}
                >
                  {money(balance)}
                </span>
                <button
                  aria-label={hidden ? "Show balance" : "Hide balance"}
                  onClick={() => setHidden((v) => !v)}
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 transition-colors duration-150 hover:bg-white/20"
                >
                  {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <p className="mt-3 text-sm opacity-70">Business checking · •••• 4821</p>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-white/5" />
          <Link
            to="/transfer"
            className="gradient-champagne group relative mt-6 flex h-14 items-center justify-between rounded-full pl-6 pr-2 text-[15px] font-bold tracking-tight text-primary shadow-champagne transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-[0.98]"
          >
            Send money
            <span className="grid size-10 place-items-center rounded-full bg-primary text-champagne transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowUpRight className="size-[18px]" />
            </span>
          </Link>
        </section>

        <section className="min-w-0 rounded-2xl bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Your cards</h2>
            <span className="text-xs text-muted-foreground">{cards.length} cards</span>
          </div>
          <div className="no-scrollbar -mx-1 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1">
            {cards.map((card) => (
              <article
                key={card.id}
                className="w-[230px] shrink-0 snap-start rounded-2xl bg-primary p-4 text-primary-foreground transition-transform duration-200 hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
                    {card.label}
                  </span>
                  <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">
                    {card.network}
                  </span>
                </div>
                <p className="mt-6 whitespace-nowrap font-mono text-sm tracking-[0.1em]">
                  •••• •••• •••• {card.last4}
                </p>
                <div className="mt-4 flex items-end justify-between text-[11px] opacity-80">
                  <span>{card.holder}</span>
                  <span>{card.expiry}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-5">
        <section className="min-w-0 rounded-2xl bg-card p-6 shadow-card">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-bold">Spending overview</h2>
            <span className="text-xs text-muted-foreground">Last 7 days</span>
          </div>
          <p className="mt-3 text-2xl font-extrabold">
            {money(weekly.reduce((a, b) => a + b.amount, 0))}
          </p>
          <div className="mt-5 flex h-32 gap-2">
            {weekly.map((w) => (
              <div key={w.day} className="group flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-accent/25 transition-all duration-200 group-hover:bg-accent"
                    style={{ height: `${(w.amount / max) * 100}%` }}
                    title={money(w.amount)}
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">{w.day}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="min-w-0 rounded-2xl bg-card p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Recent transactions</h2>
          </div>
          <ul className="mt-2 divide-y divide-border">
            {transactions.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-3 py-3.5 transition-colors duration-150 hover:bg-secondary/60"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-muted-foreground">
                  {t.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{t.merchant}</p>
                  <p className="text-xs text-muted-foreground">{t.category}</p>
                </div>
                <div className="text-right">
                  <p
                    className={cn(
                      "text-sm font-bold tabular-nums",
                      t.amount > 0 ? "text-success" : "text-destructive",
                    )}
                  >
                    {t.amount > 0 ? "+" : "−"}
                    {money(Math.abs(t.amount))}
                  </p>
                  <p className="text-xs text-muted-foreground">{t.when}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
