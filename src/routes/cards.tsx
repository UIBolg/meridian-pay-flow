import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AddCard } from "@/components/add-card";
import { CardFace } from "@/components/card-face";
import { CardIcon, CopyIcon, EyeIcon, EyeOffIcon, FreezeIcon } from "@/components/icons";
import {
  AddButton,
  BackTitle,
  BottomBar,
  DetailRow,
  EmptyState,
  Field,
  listRow,
  PageTitle,
  PopUp,
  Section,
  TxnRow,
} from "@/components/kit";
import { OwnerCheck } from "@/components/owner-check";
import { PinCheck } from "@/components/pin-check";
import {
  CARD_DAYS,
  cardSecrets,
  limitUsed,
  recentOn,
  replaceCard,
  setFrozen,
  setLimit,
  spentOn,
  useAccount,
  useOwner,
  type Card,
} from "@/lib/account";
import { money, t, westernDigits } from "@/lib/i18n";
import { successFeedback, useBackButton } from "@/lib/native";
import { copyText } from "@/lib/share";
import { spaced } from "@/lib/user";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cards")({
  validateSearch: (search: Record<string, unknown>): { id?: string | undefined } =>
    typeof search["id"] === "string" ? { id: search["id"] } : {},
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
  const { id } = Route.useSearch();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const open = cards.find((c) => c.id === id);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [id]);

  if (adding) return <AddCard onBack={() => setAdding(false)} onDone={() => setAdding(false)} />;

  if (open)
    return (
      <CardScreen
        key={open.id}
        card={open}
        onBack={() =>
          router.history.canGoBack()
            ? router.history.back({ ignoreBlocker: true })
            : void router.navigate({ to: "/cards", search: {}, replace: true })
        }
      />
    );

  if (cards.length === 0)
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title={t("Cards")}
          detail={
            cards.length === 1
              ? t("1 card · {active} active", { active: working })
              : t("{n} cards · {active} active", { n: cards.length, active: working })
          }
        />
        <AddButton label={t("a card")} onClick={() => setAdding(true)} />
      </div>
      <ul className="space-y-3">
        {cards.map((card) => (
          <li key={card.id}>
            <button
              onClick={() => void router.navigate({ to: "/cards", search: { id: card.id } })}
              className="press block w-full rounded-2xl"
            >
              <CardFace
                {...card}
                usage={{
                  spent: spentOn(card, transactions),
                  percent: limitUsed(card, transactions),
                  limit: card.limit,
                }}
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Everything about one card. */
function CardScreen({ card, onBack }: { card: Card; onBack: () => void }) {
  const { transactions } = useAccount();
  const owner = useOwner();
  const [editing, setEditing] = useState(false);
  const [losing, setLosing] = useState(false);
  /** The number is only shown after Face ID or the PIN. */
  const [secret, setSecret] = useState<"hidden" | "asking" | "pin" | "shown">("hidden");
  useBackButton(onBack, true, { web: false });

  const spent = spentOn(card, transactions);
  const used = limitUsed(card, transactions);
  const list = recentOn(card, transactions);
  const name = t(card.label);
  const { number, cvv } = cardSecrets(card);
  const shown = secret === "shown";

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setSecret("hidden"), 60_000);
    return () => clearTimeout(timer);
  }, [shown]);

  if (secret === "pin")
    return (
      <PinCheck
        detail={t("To see the card number")}
        onBack={() => setSecret("hidden")}
        onPass={() => setSecret("shown")}
      />
    );

  return (
    <div data-focus-flow className="flow">
      <BackTitle title={name} onBack={onBack} />
      <div className="mt-4 space-y-3">
        <CardFace {...card} holder={owner.name} number={shown ? spaced(number) : undefined} />

        <section className="rounded-2xl bg-card px-5 shadow-card">
          <button
            onClick={() => setSecret(shown ? "hidden" : "asking")}
            aria-expanded={shown}
            className={cn(listRow, "font-semibold")}
          >
            <span className="flex-1">{t(shown ? "Hide card number" : "Show card number")}</span>
            {shown ? <EyeOffIcon /> : <EyeIcon />}
          </button>
          {shown && (
            <div className="divide-y divide-border border-t border-border">
              <button
                onClick={() => void copyText(number, t("Card number copied"))}
                className={listRow}
              >
                <span className="flex-1 font-semibold">{t("Copy card number")}</span>
                <CopyIcon className="size-5 text-accent" />
              </button>
              <dl className="text-base">
                <DetailRow label={t("Security code (CVV)")}>
                  <span className="tabular-nums select-text">{cvv}</span>
                </DetailRow>
              </dl>
              <p className="py-3 text-xs text-muted-foreground">
                {t("Demo: this isn't a real card.")}
              </p>
            </div>
          )}
        </section>

        <Section
          title={t("Monthly limit")}
          aside={
            !editing && (
              <button
                onClick={() => setEditing(true)}
                className="press -my-3 -me-3 h-11 px-3 text-sm font-semibold text-accent"
              >
                {t("Change")}
              </button>
            )
          }
        >
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 text-sm tabular-nums">
            <span className="text-base font-semibold">
              {t("{amount} spent", { amount: money(spent) })}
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
          {editing && <LimitForm card={card} spent={spent} onDone={() => setEditing(false)} />}
        </Section>

        <Section title={t("Card activity")} aside={t("Last {n} days", { n: CARD_DAYS })}>
          {list.length > 0 ? (
            <ul className="mt-2 divide-y divide-border">
              {list.map((x) => (
                <TxnRow key={x.id} txn={x} />
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              {t("You haven't used this card yet.")}
            </p>
          )}
        </Section>
      </div>

      <button onClick={() => setLosing(true)} className="btn-delete mt-3">
        {t("Lost or stolen card")}
      </button>

      <BottomBar>
        <button
          onClick={() => {
            setFrozen(card.id, !card.frozen);
            toast(t(card.frozen ? "{name} is active" : "{name} is frozen", { name }));
          }}
          className={card.frozen ? "btn-form" : "btn-quiet"}
        >
          <FreezeIcon /> {t(card.frozen ? "Unfreeze card" : "Freeze card")}
        </button>
      </BottomBar>

      <OwnerCheck
        open={secret === "asking"}
        detail={t("To see the card number")}
        onClose={() => setSecret("hidden")}
        onPass={() => setSecret("shown")}
        onUsePin={() => setSecret("pin")}
      />
      <PopUp
        title={t("Block and replace this card?")}
        open={losing}
        onClose={() => setLosing(false)}
      >
        <p aria-hidden="true" className="px-1 text-xl font-bold">
          {t("Block and replace this card?")}
        </p>
        <p className="mt-2 px-1 text-sm text-muted-foreground">
          {t(
            card.network === "VISA"
              ? "The old card stops working now, and you can't undo this. The new one has another number and arrives in 3 to 5 business days."
              : "The old card stops working now, and you can't undo this. The new one has another number and is ready right away.",
          )}
        </p>
        <button onClick={() => setLosing(false)} className="btn-quiet mt-6">
          {t("Keep this card")}
        </button>
        <button
          onClick={() => {
            const next = replaceCard(card.id);
            setLosing(false);
            setSecret("hidden");
            successFeedback();
            document.getElementById("app-scroll")?.scrollTo(0, 0);
            toast(t("Old card blocked. The new one ends in {n}.", { n: next }));
          }}
          className="btn-form mt-3 bg-destructive text-destructive-foreground"
        >
          {t("Block and replace")}
        </button>
      </PopUp>
    </div>
  );
}

function LimitForm({ card, spent, onDone }: { card: Card; spent: number; onDone: () => void }) {
  const [value, setValue] = useState(String(card.limit));
  const [tried, setTried] = useState(false);
  const error =
    (!(Number(value) > 0) && t("Enter a limit above 0")) ||
    (Number(value) < spent &&
      t("You already spent {amount}. The limit can't be lower", { amount: money(spent) }));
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
        <button type="submit" className="btn-form">
          {t("Save")}
        </button>
      </div>
    </form>
  );
}
