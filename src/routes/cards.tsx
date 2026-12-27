import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AddCard } from "@/components/add-card";
import { CardFace } from "@/components/card-face";
import { CardIcon, FreezeIcon, PlusIcon } from "@/components/icons";
import { EmptyState, Field, PageTitle, Section, Toggle, TxnRow } from "@/components/kit";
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

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const active = cards.find((c) => c.id === activeId) ?? cards[0];
  const activeTxns = transactions.filter((x) => x.cardId === active?.id);

  if (adding)
    return (
      <AddCard
        onBack={() => setAdding(false)}
        onDone={(id) => {
          setActiveId(id);
          setAdding(false);
        }}
      />
    );

  if (!active)
    return (
      <div className="flow gap-5">
        <PageTitle title={t("Cards")} detail={t("Pay in shops and online")} />
        <EmptyState
          icon={<CardIcon className="size-7" />}
          title={t("Get your first card")}
          detail={t("Give it a name, set a monthly limit and freeze it any time.")}
          action={t("Add a card")}
          onAction={() => setAdding(true)}
        />
      </div>
    );

  const working = cards.filter((c) => !c.frozen).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <PageTitle
          title={t("Cards")}
          detail={
            cards.length === 1
              ? t("1 card · {active} active", { active: working })
              : t("{n} cards · {active} active", { n: cards.length, active: working })
          }
        />
        <button
          onClick={() => setAdding(true)}
          aria-label={t("Add a card")}
          className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-accent ps-3 pe-4 text-sm font-bold text-accent-foreground"
        >
          <PlusIcon /> {t("Add")}
        </button>
      </div>

      {cards.map((card) => {
        const used = limitUsed(card);
        const isActive = card.id === active.id;
        return (
          <div key={card.id} className="space-y-3">
            <button
              onClick={() => setActiveId(card.id)}
              aria-pressed={isActive}
              className={cn(
                "press block w-full rounded-2xl",
                isActive && "ring-2 ring-accent ring-offset-2 ring-offset-background",
              )}
            >
              <CardFace {...card} holder={owner.name} />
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

      <Section title={t("Card activity")} aside={`${t(active.label)} •••• ${active.last4}`}>
        <ul className="mt-2 divide-y divide-border">
          {activeTxns.map((x) => (
            <TxnRow key={x.id} txn={x} />
          ))}
          {activeTxns.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">
              {t("You haven't used this card yet.")}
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
    (!(Number(value) > 0) && t("Enter a limit above 0")) ||
    (Number(value) < card.spent &&
      t("You already spent {amount}. The limit can't be lower", { amount: money(card.spent) }));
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
