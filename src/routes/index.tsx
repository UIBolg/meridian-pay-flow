import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CardIcon, ChevronIcon, EyeIcon, EyeOffIcon, InvoiceIcon } from "@/components/icons";
import { GetApp } from "@/components/get-app";
import { ButtonArrow, PageTitle, Panel, Section, TxnRow } from "@/components/kit";
import { limitUsed, owed, useAccount } from "@/lib/account";
import { money, weekly } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Wared" },
      {
        name: "description",
        content: "See your Wared balance, cards, weekly spending and recent transactions.",
      },
      { property: "og:title", content: "Wared" },
      {
        property: "og:description",
        content: "Balance, cards, spending insights and recent activity at a glance.",
      },
    ],
  }),
  component: Dashboard,
});

const weekTotal = weekly.reduce((sum, w) => sum + w.amount, 0);
const weekMax = Math.max(...weekly.map((w) => w.amount));

function Dashboard() {
  const { balance, transactions, cards, invoices } = useAccount();
  const waiting = owed(invoices);
  const [hidden, setHidden] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const picked = weekly.find((w) => w.day === day);
  const nearLimit = cards.filter((c) => limitUsed(c) > 90);

  return (
    <div className="space-y-5">
      <GetApp />

      <div className="flex items-center justify-between gap-3">
        <PageTitle title="Good morning, Alex" detail="Thursday, March 13" />
        <Link
          to="/settings"
          aria-label="Open settings"
          className="press grid size-11 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
        >
          AM
        </Link>
      </div>

      <Panel>
        <p className="text-sm text-primary-muted">Total balance</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-4xl font-bold tabular-nums tracking-tight">
            {hidden ? "••••••" : money(balance)}
          </p>
          <button
            aria-label={hidden ? "Show balance" : "Hide balance"}
            onClick={() => setHidden((v) => !v)}
            className="press grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft"
          >
            {hidden ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        <p className="mt-1 text-sm text-primary-muted">Business checking · •••• 4821</p>
        <Link to="/transfer" className="btn-main group mt-6">
          Send money
          <ButtonArrow />
        </Link>
      </Panel>

      {waiting.count > 0 && (
        <Link
          to="/invoices"
          className="press flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <InvoiceIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              Clients owe you {money(waiting.total)}
            </span>
            <span className="block text-xs text-muted-foreground">
              {waiting.count} not paid{waiting.late > 0 && ` · ${waiting.late} late`}
            </span>
          </span>
          <ChevronIcon className="size-4 text-muted-foreground" />
        </Link>
      )}

      {nearLimit.map((card) => (
        <Link
          key={card.id}
          to="/cards"
          className="press flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive-soft text-destructive">
            <CardIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              {card.label} is near its limit
            </span>
            <span className="block text-xs text-muted-foreground">
              {limitUsed(card)}% used{card.frozen && " · Frozen"}
            </span>
          </span>
          <ChevronIcon className="size-4 text-muted-foreground" />
        </Link>
      ))}

      <Section title="Spending" aside={picked ? picked.day : "Last 7 days"}>
        <p aria-live="polite" className="mt-1 text-2xl font-bold tabular-nums">
          {money(picked ? picked.amount : weekTotal)}
        </p>
        <div className="mt-5 flex h-36">
          {weekly.map((w) => (
            <button
              key={w.day}
              aria-label={`${w.day}, ${money(w.amount)}`}
              aria-pressed={w.day === day}
              onClick={() => setDay(w.day === day ? null : w.day)}
              className="group flex flex-1 flex-col items-center gap-2 px-1"
            >
              <span className="flex w-full flex-1 items-end">
                <span
                  className={cn(
                    "w-full rounded-t-md transition-colors duration-150",
                    w.day === day ? "bg-accent" : "bg-accent/25 group-active:bg-accent/50",
                  )}
                  style={{ height: `${(w.amount / weekMax) * 100}%` }}
                />
              </span>
              <span
                className={cn(
                  "text-xs",
                  w.day === day ? "font-bold text-accent" : "text-muted-foreground",
                )}
              >
                {w.day}
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="Recent payments"
        aside={
          <Link
            to="/payments"
            className="press -my-3 -mr-3 grid h-11 place-items-center px-3 text-sm font-semibold text-accent"
          >
            See all
          </Link>
        }
      >
        <ul className="mt-2 divide-y divide-border">
          {transactions.slice(0, 6).map((t) => (
            <TxnRow key={t.id} txn={t} />
          ))}
        </ul>
      </Section>
    </div>
  );
}
