import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CheckIcon, PlusIcon, ShareIcon } from "@/components/icons";
import {
  BackButton,
  BigMoney,
  ButtonArrow,
  Initials,
  Keypad,
  Panel,
  SearchField,
  Sheet,
} from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import { PinCheck } from "@/components/pin-check";
import { cn } from "@/lib/utils";
import { successFeedback, useBackButton } from "@/lib/native";
import {
  accountOf,
  matches,
  purposes,
  sendMoney,
  useAccount,
  useOwner,
  type Purpose,
} from "@/lib/account";
import { amountOnly, currency, dayLabel, money, t, westernDigits } from "@/lib/i18n";
import type { Person, Txn } from "@/lib/mock-data";
import { shareReceipt } from "@/lib/share";

export const Route = createFileRoute("/transfer")({
  head: () => ({
    meta: [
      { title: "Send Money — Wared" },
      {
        name: "description",
        content:
          "Send money instantly to saved recipients with Wared: pick a person, set an amount, confirm.",
      },
      { property: "og:title", content: "Send Money — Wared" },
      {
        property: "og:description",
        content: "A transfer you write as one sentence: who, how much and what for.",
      },
    ],
  }),
  component: TransferPage,
});

/** Added to the amount with one tap. */
const quickAmounts = [5, 10, 50];

type Step = "who" | "amount" | "ready" | "pin" | "sent";

const titles = { who: "Send money to", amount: "Enter amount", ready: "Review and send" };

/** The part of the sentence that can be filled in or changed. */
function Blank({
  label,
  filled,
  active = false,
  onClick,
  children,
}: {
  label: string;
  filled: boolean;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active || undefined}
      className={cn(
        // The tap area is taller than the words.
        "press relative min-w-0 max-w-full border-b-2 text-start font-bold break-words after:absolute after:inset-x-0 after:-inset-y-1.5 rtl:pb-2",
        active ? "border-accent" : "border-control/40",
        filled || active ? "text-accent" : "text-muted-foreground",
      )}
    >
      <span className="sr-only">{label}: </span>
      {children}
    </button>
  );
}

/** The amount as part of the sentence, with a smaller currency. */
function Sum({ value }: { value: string }) {
  return (
    <span className="inline-flex items-baseline gap-2 whitespace-nowrap tabular-nums rtl:flex-row-reverse">
      <span className="text-[0.6em] font-semibold">{currency()}</span>
      <span dir="ltr">{value}</span>
    </span>
  );
}

const line = "flex flex-wrap items-baseline gap-x-2.5 gap-y-1";
const bigText = "text-4xl font-bold tracking-tight max-[359px]:text-3xl";
const chip = "press h-11 rounded-full px-4 text-sm font-bold tabular-nums";

/** The transfer is one sentence: "Send Omar JD 45 for lunch". Each step fills in one part. */
function TransferPage() {
  const { balance, people, recent } = useAccount();
  const owner = useOwner();
  const [adding, setAdding] = useState(false);
  const [sent, setSent] = useState<Txn | null>(null);
  const [step, setStep] = useState<Step>("who");
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState<Person | null>(null);
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState<Purpose | null>(null);
  const [note, setNote] = useState("");

  const search = query.trim().toLowerCase();
  // The last people paid come first, then everyone else by name.
  const list = useMemo(() => {
    const place = (p: Person) => (recent.includes(p.id) ? recent.indexOf(p.id) : recent.length);
    return people
      .filter((p) => matches(search, [p.name, p.bank, p.last4]))
      .sort((a, b) => place(a) - place(b) || t(a.name).localeCompare(t(b.name)));
  }, [people, recent, search]);

  const numeric = Number(amount || 0);
  const overBalance = numeric > balance;
  const amountOk = numeric > 0 && !overBalance;

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step, adding]);

  const back = () => setStep(step === "ready" ? "amount" : "who");
  useBackButton(back, step === "amount" || step === "ready");

  const reset = () => {
    setStep("who");
    setPerson(null);
    setAmount("");
    setPurpose(null);
    setNote("");
    setQuery("");
    setSent(null);
  };

  const select = (p: Person) => {
    setPerson(p);
    setQuery("");
    setStep(amountOk ? "ready" : "amount");
  };

  const confirm = () => {
    if (!person) return;
    setSent(sendMoney(person, numeric, purpose, note));
    successFeedback();
    setStep("sent");
  };

  const tapKey = (key: string) => {
    setAmount((prev) => {
      if (key === "back") return prev.slice(0, -1);
      if (key === ".") return prev.includes(".") ? prev : prev === "" ? "0." : prev + ".";
      const decimals = prev.split(".")[1];
      if (decimals !== undefined && decimals.length >= 3) return prev;
      return prev === "0" ? key : prev + key;
    });
  };

  // Whole fils, so 0.1 and 0.2 make 0.3.
  const add = (value: number) =>
    setAmount(String((Math.round(numeric * 1000) + value * 1000) / 1000));

  const instant = person?.bank === "Wared";
  const arrival = t(instant ? "Instant" : "1–2 business days");

  if (adding)
    return (
      <PersonForm
        suggestedName={query.trim()}
        onBack={() => setAdding(false)}
        onSaved={(p) => {
          setAdding(false);
          select(p);
        }}
      />
    );

  if (step === "pin" && person)
    return (
      <PinCheck
        detail={t("To send {amount} to {name}", { amount: money(numeric), name: t(person.name) })}
        onPass={confirm}
        onBack={() => setStep("ready")}
      />
    );

  if (step === "sent" && person && sent)
    return (
      <div data-focus-flow className="flex min-h-full flex-col">
        <Panel className="flex flex-1 flex-col justify-between gap-8 rounded-3xl p-6 [@media(max-height:765px)]:gap-3 [@media(max-height:765px)]:p-5">
          <div className="flex items-center gap-3">
            <span className="animate-pop grid size-10 place-items-center rounded-full bg-success text-success-foreground">
              <CheckIcon />
            </span>
            <h1 className="text-base font-bold">{t("Transfer sent")}</h1>
          </div>

          <div>
            <BigMoney value={numeric} />
            <p className="mt-2 text-2xl font-bold break-words">
              {t(instant ? "is with {name} now" : "is on its way to {name}", {
                name: t(person.name),
              })}
            </p>
            <p className="mt-3 text-sm text-primary-muted">{accountOf(person)}</p>
            {purpose && (
              <p className="mt-1 text-sm text-primary-muted">
                {t("Purpose")}: {t(purpose)}
              </p>
            )}
            {note.trim() && (
              <p className="mt-1 text-sm break-words text-primary-muted">
                {t("Note")}: <bdi>{note.trim()}</bdi>
              </p>
            )}
          </div>

          {/* The way from one account to the other. It is full when the money is already there. */}
          <div>
            <div aria-hidden="true" className="flex items-center gap-2">
              <Initials name={owner.name} />
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-primary-soft">
                <span
                  className={cn(
                    "block h-full rounded-full bg-accent",
                    instant ? "w-full" : "w-1/3",
                  )}
                />
              </span>
              <Initials
                name={person.name}
                className={cn(!instant && "bg-primary-soft text-primary-muted")}
              />
            </div>
            <dl className="mt-3 flex justify-between gap-4 text-sm">
              <div>
                <dt className="text-primary-muted">{t("Sent")}</dt>
                <dd className="font-semibold">{dayLabel(sent.day)}</dd>
              </div>
              <div className="text-end">
                <dt className="text-primary-muted">{t("Arrives")}</dt>
                <dd className="font-semibold">{arrival}</dd>
              </div>
            </dl>
          </div>
        </Panel>
        <Link to="/" className="btn-main group mt-4">
          {t("Done")}
          <ButtonArrow />
        </Link>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button onClick={() => void shareReceipt(sent)} className="btn-quiet">
            <ShareIcon /> {t("Share receipt")}
          </button>
          <button onClick={reset} className="btn-quiet">
            {t("Send another")}
          </button>
        </div>
      </div>
    );

  if (step === "amount")
    return (
      <div data-focus-flow className="flex min-h-full flex-col">
        <h1 className="sr-only">{t(titles.amount)}</h1>
        <div className="flex h-11 shrink-0 items-center justify-between gap-3">
          <BackButton onBack={back} />
          <p className="text-sm text-muted-foreground tabular-nums">
            {t("Available: {amount}", { amount: money(balance) })}
          </p>
        </div>

        {/* Who gets the money, in full, so a wrong account is easy to spot. */}
        <button
          onClick={() => setStep("who")}
          className="press mt-4 shrink-0 rounded-3xl bg-card p-5 text-start shadow-card [@media(max-height:765px)]:mt-2 [@media(max-height:765px)]:p-3"
        >
          <span className="flex items-center gap-4">
            {person && (
              <Initials
                name={person.name}
                className="size-16 text-xl [@media(max-height:765px)]:size-12 [@media(max-height:765px)]:text-base"
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground [@media(max-height:765px)]:sr-only">
                {t("To")}
              </span>
              <span className="line-clamp-2 text-xl font-bold break-words">
                {person ? t(person.name) : t("someone")}
              </span>
              {person && (
                <span className="block truncate text-sm text-muted-foreground">
                  {accountOf(person)}
                </span>
              )}
            </span>
            <span className="shrink-0 text-sm font-semibold text-accent max-[359px]:sr-only">
              {t("Change")}
            </span>
          </span>
          {person && (
            <span className="mt-4 flex justify-between gap-4 border-t border-border pt-4 text-sm font-semibold [@media(max-height:765px)]:hidden">
              <span>
                <span className="font-normal text-muted-foreground">{t("Arrives")}: </span>
                {arrival}
              </span>
              <span>{t("No fee")}</span>
            </span>
          )}
        </button>

        <div className="my-auto py-1">
          <div
            className={cn(
              "flex w-fit max-w-full items-baseline gap-2 border-b-2 rtl:flex-row-reverse",
              overBalance ? "border-destructive text-destructive" : "border-accent text-accent",
            )}
          >
            <span className="text-2xl font-semibold">{currency()}</span>
            <input
              autoFocus
              aria-label={t("Amount")}
              aria-invalid={overBalance}
              aria-describedby="amount-problem"
              dir="ltr"
              // The dot is narrower than a digit.
              style={{
                width: `${Math.max(1, amount.length) + (amount.includes(".") ? -0.7 : 0.1)}ch`,
              }}
              inputMode="none"
              value={amount}
              onChange={(e) => {
                const typed = westernDigits(e.target.value);
                if (/^\d*\.?\d{0,3}$/.test(typed)) setAmount(typed);
              }}
              placeholder="0"
              className={cn(
                "h-16 min-w-0 max-w-[260px] bg-transparent p-0 font-bold tabular-nums tracking-tight outline-none placeholder:text-accent",
                amount.length > 6 ? "text-4xl" : "text-6xl",
              )}
            />
          </div>
          <p
            id="amount-problem"
            aria-live="polite"
            className="mt-1 text-sm font-semibold text-destructive"
          >
            {overBalance && t("More than your balance of {amount}", { amount: money(balance) })}
          </p>
        </div>

        {/* The row runs off the edge, so it is clear that there is more. */}
        <section
          className={cn(
            "shrink-0 pb-3 [@media(max-height:765px)]:pb-2",
            // Small phones need the room for the warning.
            overBalance && "[@media(max-height:765px)]:hidden",
          )}
        >
          <h2 className="text-sm font-bold [@media(max-height:765px)]:sr-only">{t("Purpose")}</h2>
          <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 [@media(max-height:765px)]:mt-0">
            {purposes.map((p) => (
              <button
                key={p}
                aria-pressed={purpose === p}
                onClick={(e) => {
                  setPurpose(purpose === p ? null : p);
                  e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" });
                }}
                className={cn(
                  chip,
                  "shrink-0",
                  purpose === p ? "bg-accent text-accent-foreground" : "bg-card shadow-card",
                )}
              >
                {t(p)}
              </button>
            ))}
          </div>
        </section>

        <Sheet>
          <div className="grid grid-cols-4 gap-2 [@media(max-height:625px)]:hidden">
            {quickAmounts.map((v) => (
              <button
                key={v}
                aria-label={t("Add {amount}", { amount: money(v) })}
                onClick={() => add(v)}
                className={cn(chip, "bg-accent-soft px-0 text-accent")}
              >
                <span dir="ltr">+{v}</span>
              </button>
            ))}
            <button
              onClick={() => setAmount(balance.toFixed(3))}
              className={cn(chip, "bg-accent-soft px-0 text-accent")}
            >
              {t("Max")}
            </button>
          </div>
          <div className="my-2">
            <Keypad onKey={tapKey} />
          </div>
          <button
            disabled={!amountOk}
            onClick={() => setStep(person ? "ready" : "who")}
            className="btn-main group"
          >
            {t("Continue")}
            <ButtonArrow />
          </button>
        </Sheet>
      </div>
    );

  if (step === "ready" && person)
    return (
      <div data-focus-flow className="flex min-h-full flex-col">
        <h1 className="sr-only">{t(titles.ready)}</h1>
        <BackButton onBack={back} />

        <div className="my-auto py-6 [@media(max-height:765px)]:py-1">
          <div className={cn(line, bigText)}>
            <span>{t("Send")}</span>
            <Blank label={t("To")} filled onClick={() => setStep("who")}>
              {t(person.name)}
            </Blank>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{accountOf(person)}</p>
          <div className={cn(line, bigText, "mt-4")}>
            <Blank label={t("Amount")} filled onClick={() => setStep("amount")}>
              <Sum value={amountOnly(numeric)} />
            </Blank>
          </div>
          <div className={cn(line, bigText, "mt-4")}>
            <span>{t("for")}</span>
            <Blank label={t("Purpose")} filled={!!purpose} onClick={() => setStep("amount")}>
              {purpose ? t(purpose) : t("what? (optional)")}
            </Blank>
          </div>
          <input
            aria-label={t("Note (optional)")}
            dir={note ? "auto" : undefined}
            value={note}
            maxLength={60}
            enterKeyHint="done"
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            placeholder={t("Add a note (optional)")}
            className="field mt-8 [@media(max-height:765px)]:mt-5"
          />
        </div>

        <Sheet className="pt-5">
          <dl className="flex justify-between gap-4 px-2 text-sm">
            {[
              [t("Arrives"), arrival],
              [t("Fee"), t("No fee")],
              [t("From"), `•••• ${owner.last4}`],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <button onClick={() => setStep("pin")} className="btn-main group mt-5">
            {t("Send {amount}", { amount: money(numeric) })}
            <ButtonArrow />
          </button>
        </Sheet>
      </div>
    );

  const tile = "press flex h-full w-full flex-col rounded-2xl p-4 text-start";
  return (
    <div>
      <h1 className="sr-only">{t(titles.who)}</h1>
      <div className={cn(line, bigText, "pt-2")}>
        <span>{t("Send")}</span>
        <Blank
          label={t("To")}
          filled={!!person}
          active
          onClick={() => document.getElementById("find-person")?.querySelector("input")?.focus()}
        >
          {person ? t(person.name) : t("someone")}
        </Blank>
      </div>
      <div className={cn(line, bigText, "mt-3")}>
        <Blank label={t("Amount")} filled={numeric > 0} onClick={() => setStep("amount")}>
          <Sum value={numeric > 0 ? amountOnly(numeric) : "0"} />
        </Blank>
      </div>

      <div className="mt-8 flex h-11 items-center justify-between">
        <h2 className="text-base font-bold">{t("Who gets it?")}</h2>
        <Link
          to="/people"
          className="press -me-3 grid h-11 place-items-center px-3 text-sm font-semibold text-accent"
        >
          {t("Manage")}
        </Link>
      </div>
      <div id="find-person" className="mt-1">
        <SearchField
          value={query}
          onChange={setQuery}
          label={t("Search people")}
          placeholder={t("Search name or bank")}
        />
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-3">
        <li>
          <button
            onClick={() => setAdding(true)}
            className={cn(tile, "justify-between gap-3 bg-accent-soft text-accent")}
          >
            <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
              <PlusIcon />
            </span>
            <span className="line-clamp-2 w-full text-sm font-semibold break-words">
              {search ? t("Add “{name}”", { name: query.trim() }) : t("Add a new person")}
            </span>
          </button>
        </li>
        {list.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => select(p)}
              className={cn(
                tile,
                "gap-3 bg-card shadow-card",
                p.id === person?.id && "ring-2 ring-accent",
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <Initials name={p.name} />
                <span className="text-xs text-muted-foreground tabular-nums">•••• {p.last4}</span>
              </span>
              <span className="w-full">
                <span className="block truncate text-sm font-semibold">{t(p.name)}</span>
                <span className="block truncate text-xs text-muted-foreground">{t(p.bank)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {search && list.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {t("No one matches that search.")}
        </p>
      )}
    </div>
  );
}
