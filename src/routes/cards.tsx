import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Snowflake } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { cards as initialCards, money, transactions } from "@/lib/mock-data";

export const Route = createFileRoute("/cards")({
  head: () => ({
    meta: [
      { title: "Cards — Central Bank" },
      {
        name: "description",
        content:
          "Manage your Central Bank cards: freeze, track spending limits, and review activity.",
      },
    ],
  }),
  component: CardsPage,
});

function CardsPage() {
  const [cards, setCards] = useState(initialCards);
  const [activeId, setActiveId] = useState(initialCards[0]!.id);

  const toggleFreeze = (id: string) => {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, frozen: !c.frozen };
        toast(next.frozen ? `${c.label} frozen` : `${c.label} unfrozen`);
        return next;
      }),
    );
  };

  const active = cards.find((c) => c.id === activeId) ?? cards[0]!;
  const activeTxns = transactions.filter((t) => t.cardId === active.id);

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Cards</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {cards.length} cards · {cards.filter((c) => !c.frozen).length} active
          </p>
        </div>
        <button
          onClick={() => toast("Virtual card creation isn't wired up in this prototype")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-accent-foreground shadow-card transition-opacity duration-150 hover:opacity-90"
        >
          <Plus className="size-4" /> Add card
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const pct = Math.min(100, Math.round((card.spent / card.limit) * 100));
          const isActive = card.id === active.id;
          return (
            <div key={card.id} className="space-y-3">
              <button
                onClick={() => setActiveId(card.id)}
                className={cn(
                  "w-full rounded-2xl bg-primary p-5 text-left text-primary-foreground shadow-card transition-all duration-200",
                  card.frozen && "opacity-60 saturate-50",
                  isActive
                    ? "ring-2 ring-accent ring-offset-2 ring-offset-background"
                    : "hover:-translate-y-1",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
                    {card.label}
                  </span>
                  <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">
                    {card.network}
                  </span>
                </div>
                <p className="mt-7 font-mono text-base tracking-[0.18em]">
                  •••• •••• •••• {card.last4}
                </p>
                <div className="mt-5 flex items-end justify-between text-[11px] opacity-80">
                  <span>{card.holder}</span>
                  <span>{card.expiry}</span>
                </div>
              </button>

              <div className="rounded-2xl bg-card p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <Snowflake className="size-3.5" />
                    {card.frozen ? "Frozen" : "Freeze card"}
                  </span>
                  <button
                    role="switch"
                    aria-checked={card.frozen}
                    aria-label={card.frozen ? `Unfreeze ${card.label}` : `Freeze ${card.label}`}
                    onClick={() => toggleFreeze(card.id)}
                    className={cn(
                      "relative h-5 w-9 shrink-0 rounded-full transition-colors duration-150",
                      card.frozen ? "bg-accent" : "bg-input",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute left-0.5 top-0.5 size-4 rounded-full bg-background shadow transition-transform duration-150",
                        card.frozen && "translate-x-4",
                      )}
                    />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold">{money(card.spent)} spent</span>
                    <span className="text-muted-foreground">of {money(card.limit)}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        pct > 90 ? "bg-destructive" : pct > 70 ? "bg-warning" : "bg-accent",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl bg-card p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">{active.label} · recent activity</h2>
          <span className="text-xs text-muted-foreground">•••• {active.last4}</span>
        </div>
        <ul className="mt-2 divide-y divide-border">
          {activeTxns.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-3.5">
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
          {activeTxns.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">
              No activity yet on this card.
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
