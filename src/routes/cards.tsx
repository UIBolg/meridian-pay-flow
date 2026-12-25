import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { FreezeIcon } from "@/components/icons";
import { Field, PageTitle, Section, Toggle, TxnRow } from "@/components/kit";
import { limitUsed, setFrozen, setLimit, useAccount } from "@/lib/account";
import { money } from "@/lib/mock-data";
import { useBackButton } from "@/lib/native";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cards")({
  head: () => ({
    meta: [
      { title: "Cards — Wared" },
      {
        name: "description",
        content: "Manage your Wared cards: freeze, track spending limits, and review activity.",
      },
    ],
  }),
  component: CardsPage,
});

function CardsPage() {
  const { cards, transactions } = useAccount();
  const [activeId, setActiveId] = useState(cards[0]!.id);

  const [editing, setEditing] = useState<string | null>(null);

  const active = cards.find((c) => c.id === activeId) ?? cards[0]!;
  const activeTxns = transactions.filter((t) => t.cardId === active.id);

  return (
    <div className="space-y-5">
      <PageTitle
        title="Cards"
        detail={`${cards.length} cards · ${cards.filter((c) => !c.frozen).length} active`}
      />

      {cards.map((card) => {
        const used = limitUsed(card);
        const isActive = card.id === active.id;
        return (
          <div key={card.id} className="space-y-3">
            <button
              onClick={() => setActiveId(card.id)}
              aria-pressed={isActive}
              className={cn(
                "press w-full rounded-2xl p-5 text-left text-primary-foreground",
                card.frozen ? "bg-frozen" : "bg-primary",
                isActive && "ring-2 ring-accent ring-offset-2 ring-offset-background",
              )}
            >
              <span className="flex items-center justify-between text-sm">
                <span className="font-semibold">{card.label}</span>
                <span className="font-bold">{card.network}</span>
              </span>
              <span className="mt-7 block text-base font-semibold tabular-nums tracking-widest">
                •••• •••• •••• {card.last4}
              </span>
              <span className="mt-5 flex items-end justify-between text-xs">
                <span>{card.holder}</span>
                <span className="tabular-nums">{card.expiry}</span>
              </span>
            </button>

            <div className="rounded-2xl bg-card p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                  <FreezeIcon className="size-4" />
                  {card.frozen ? "Frozen" : "Freeze card"}
                </span>
                <Toggle
                  checked={card.frozen}
                  label={`Freeze ${card.label}`}
                  onChange={() => {
                    setFrozen(card.id, !card.frozen);
                    toast(`${card.label} ${card.frozen ? "unfrozen" : "frozen"}`);
                  }}
                />
              </div>
              <div className="mt-4 flex items-baseline justify-between text-xs tabular-nums">
                <span className="font-semibold">{money(card.spent)} spent</span>
                <span className="text-muted-foreground">of {money(card.limit)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                <div
                  className={cn("h-full rounded-full", used > 90 ? "bg-destructive" : "bg-accent")}
                  style={{ width: `${used}%` }}
                />
              </div>
              {editing === card.id ? (
                <LimitForm card={card} onDone={() => setEditing(null)} />
              ) : (
                <button
                  onClick={() => setEditing(card.id)}
                  aria-label={`Change limit for ${card.label}`}
                  className="press -mb-3 -ml-3 mt-1 h-11 px-3 text-sm font-semibold text-accent"
                >
                  Change limit
                </button>
              )}
            </div>
          </div>
        );
      })}

      <Section title="Card activity" aside={`${active.label} •••• ${active.last4}`}>
        <ul className="mt-2 divide-y divide-border">
          {activeTxns.map((t) => (
            <TxnRow key={t.id} txn={t} />
          ))}
          {activeTxns.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">
              No activity yet on this card.
            </li>
          )}
        </ul>
      </Section>
    </div>
  );
}

function LimitForm({
  card,
  onDone,
}: {
  card: { id: string; label: string; spent: number; limit: number };
  onDone: () => void;
}) {
  const [value, setValue] = useState(String(card.limit));
  const [tried, setTried] = useState(false);
  const error =
    Number(value) < card.spent && `Must be at least ${money(card.spent)}, already spent`;
  useBackButton(onDone, true);

  return (
    <form
      noValidate
      className="mt-5"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (error) return;
        setLimit(card.id, Number(value));
        toast(`${card.label} limit is now ${money(Number(value))}`);
        onDone();
      }}
    >
      <Field
        label="Monthly limit in dollars"
        inputMode="numeric"
        autoComplete="off"
        maxLength={7}
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
        error={tried && error}
      />
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onDone} className="btn-quiet">
          Cancel
        </button>
        <button
          type="submit"
          className="press h-12 w-full rounded-full bg-accent text-sm font-bold text-accent-foreground"
        >
          Save
        </button>
      </div>
    </form>
  );
}
