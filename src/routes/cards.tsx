import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { FreezeIcon } from "@/components/icons";
import { Field, PageTitle, Section, Toggle, TxnRow } from "@/components/kit";
import { limitUsed, setFrozen, setLimit, useAccount, useOwner } from "@/lib/account";
import { money, t, westernDigits } from "@/lib/i18n";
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
  const owner = useOwner();
  const [activeId, setActiveId] = useState(cards[0]?.id);

  const [editing, setEditing] = useState<string | null>(null);

  const active = cards.find((c) => c.id === activeId) ?? cards[0];
  const activeTxns = transactions.filter((x) => x.cardId === active?.id);

  return (
    <div className="space-y-5">
      <PageTitle
        title={t("Cards")}
        detail={t("{n} cards · {active} active", {
          n: cards.length,
          active: cards.filter((c) => !c.frozen).length,
        })}
      />

      {cards.map((card) => {
        const used = limitUsed(card);
        const isActive = card.id === active?.id;
        return (
          <div key={card.id} className="space-y-3">
            <button
              onClick={() => setActiveId(card.id)}
              aria-pressed={isActive}
              className={cn(
                "press w-full rounded-2xl p-5 text-start text-primary-foreground",
                card.frozen ? "bg-frozen" : "bg-primary",
                isActive && "ring-2 ring-accent ring-offset-2 ring-offset-background",
              )}
            >
              <span className="flex items-center justify-between text-sm">
                <span className="font-semibold">{t(card.label)}</span>
                <span className="font-bold">{card.network}</span>
              </span>
              <span className="mt-7 block text-base font-semibold tabular-nums tracking-widest">
                <span dir="ltr">•••• •••• •••• {card.last4}</span>
              </span>
              <span className="mt-5 flex items-end justify-between text-xs">
                <span>{t(owner.name)}</span>
                <span className="tabular-nums">{card.expiry}</span>
              </span>
            </button>

            <div className="rounded-2xl bg-card p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                  <FreezeIcon className="size-4" />
                  {t(card.frozen ? "Frozen" : "Freeze card")}
                </span>
                <Toggle
                  checked={card.frozen}
                  label={t("Freeze {name}", { name: t(card.label) })}
                  onChange={() => {
                    setFrozen(card.id, !card.frozen);
                    toast(
                      t(card.frozen ? "{name} is active" : "{name} is frozen", {
                        name: t(card.label),
                      }),
                    );
                  }}
                />
              </div>
              <div className="mt-4 flex items-baseline justify-between text-xs tabular-nums">
                <span className="font-semibold">
                  {t("{amount} spent", { amount: money(card.spent) })}
                </span>
                <span className="text-muted-foreground">
                  {t("of {amount}", { amount: money(card.limit) })}
                </span>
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
                  aria-label={t("Change limit for {name}", { name: t(card.label) })}
                  className="press -mb-3 -ms-3 mt-1 h-11 px-3 text-sm font-semibold text-accent"
                >
                  {t("Change limit")}
                </button>
              )}
            </div>
          </div>
        );
      })}

      {active && (
        <Section title={t("Card activity")} aside={`${t(active.label)} •••• ${active.last4}`}>
          <ul className="mt-2 divide-y divide-border">
            {activeTxns.map((x) => (
              <TxnRow key={x.id} txn={x} />
            ))}
            {activeTxns.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                {t("No activity yet on this card.")}
              </li>
            )}
          </ul>
        </Section>
      )}
      {!active && (
        <p className="rounded-2xl bg-card px-5 py-7 text-center text-sm text-muted-foreground shadow-card">
          {t("No cards yet.")}
        </p>
      )}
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
    Number(value) < card.spent &&
    t("Must be at least {amount}, already spent", { amount: money(card.spent) });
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
        toast(
          t("{name} limit is now {amount}", {
            name: t(card.label),
            amount: money(Number(value)),
          }),
        );
        onDone();
      }}
    >
      <Field
        label={t("Monthly limit in dinars")}
        inputMode="numeric"
        autoComplete="off"
        maxLength={7}
        value={value}
        onChange={(e) => setValue(westernDigits(e.target.value).replace(/\D/g, ""))}
        error={tried && error}
      />
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onDone} className="btn-quiet">
          {t("Cancel")}
        </button>
        <button
          type="submit"
          className="press h-12 w-full rounded-full bg-accent text-sm font-bold text-accent-foreground"
        >
          {t("Save")}
        </button>
      </div>
    </form>
  );
}
