import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CheckIcon, ChevronIcon, PlusIcon, ShareIcon } from "@/components/icons";
import {
  BackTitle,
  BigMoney,
  ButtonArrow,
  DetailRow,
  Details,
  Initials,
  Keypad,
  Panel,
  SearchField,
} from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import { PinCheck } from "@/components/pin-check";
import { cn } from "@/lib/utils";
import { successFeedback, useBackButton } from "@/lib/native";
import { accountOf, matches, sendMoney, useAccount } from "@/lib/account";
import { currency, money, t, westernDigits } from "@/lib/i18n";
import { ownAccount, type Person, type Txn } from "@/lib/mock-data";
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
        content: "A three-step transfer flow: recipient, amount, review and confirm.",
      },
    ],
  }),
  component: TransferPage,
});

const steps = ["Send money to", "Enter amount", "Review and send"];

const quickAmounts = [20, 50, 100];

function TransferPage() {
  const { balance, people, recent } = useAccount();
  const [adding, setAdding] = useState(false);
  const [sent, setSent] = useState<Txn | null>(null);
  const [step, setStep] = useState(0);
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState<Person | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const search = query.trim().toLowerCase();
  const list = useMemo(
    () =>
      people
        .filter((p) => matches(search, [p.name, p.bank, p.last4]))
        .sort((a, b) => t(a.name).localeCompare(t(b.name))),
    [people, search],
  );

  const numeric = Number(amount || 0);
  const fontSize = amount.length > 6 ? "text-4xl" : "text-6xl";

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step, adding]);

  useBackButton(() => setStep(step - 1), step === 1 || step === 2);

  const reset = () => {
    setStep(0);
    setPerson(null);
    setAmount("");
    setNote("");
    setQuery("");
    setSent(null);
  };

  const select = (p: Person) => {
    setPerson(p);
    setStep(1);
  };

  const confirm = () => {
    if (!person) return;
    setSent(sendMoney(person, numeric, note));
    successFeedback();
    setStep(4);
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

  const arrival = person?.bank === "Wared" ? t("Instant") : t("1–2 business days");
  const overBalance = numeric > balance;

  const recentPeople = recent.flatMap((id) => people.find((p) => p.id === id) ?? []);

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

  if (step === 3 && person)
    return (
      <PinCheck
        detail={t("To send {amount} to {name}", { amount: money(numeric), name: t(person.name) })}
        onPass={confirm}
        onBack={() => setStep(2)}
      />
    );

  return (
    <div data-focus-flow={step > 0 || undefined} className="flex min-h-full flex-col">
      {step < 3 && (
        <header className="mb-4">
          <BackTitle
            title={t(steps[step]!)}
            onBack={step > 0 ? () => setStep(step - 1) : undefined}
            aside={
              <span className="shrink-0 text-xs text-muted-foreground">
                {t("Step {n} of {all}", { n: step + 1, all: steps.length })}
              </span>
            }
          />
          <div aria-hidden="true" className="mt-3 flex gap-1.5">
            {steps.map((label, i) => (
              <span
                key={label}
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors duration-300",
                  i <= step ? "bg-accent" : "bg-border",
                )}
              />
            ))}
          </div>
        </header>
      )}

      {step === 0 && (
        <div key="s0">
          <SearchField
            value={query}
            onChange={setQuery}
            label={t("Search people")}
            placeholder={t("Search name or bank")}
          />

          {!search && recentPeople.length > 0 && (
            <section className="mt-6">
              <h2 className="text-base font-bold">{t("Recent")}</h2>
              <div
                className={cn("mt-3 flex", recentPeople.length > 4 ? "justify-between" : "gap-3")}
              >
                {recentPeople.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => select(p)}
                    className="flex w-12 flex-col items-center gap-2 press min-[360px]:w-14"
                  >
                    <Initials
                      name={p.name}
                      className="size-12 text-sm min-[360px]:size-14 min-[360px]:text-base"
                    />
                    <span className="w-full truncate text-center text-xs font-semibold">
                      {t(p.name).split(" ")[0]}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="mt-6">
            <div className="flex h-11 items-center justify-between">
              <h2 className="text-base font-bold">{t(search ? "Results" : "All people")}</h2>
              <Link
                to="/people"
                className="press -me-3 grid h-11 place-items-center px-3 text-sm font-semibold text-accent"
              >
                {t("Manage")}
              </Link>
            </div>
            <ul className="mt-1 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
              <li>
                <button
                  onClick={() => setAdding(true)}
                  className="press flex w-full items-center gap-3 py-3 text-start text-sm font-semibold text-accent"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                    <PlusIcon />
                  </span>
                  <span className="min-w-0 truncate">
                    {search ? t("Add “{name}”", { name: query.trim() }) : t("Add a new person")}
                  </span>
                </button>
              </li>
              {list.map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => select(p)}
                    className="flex w-full items-center gap-3 py-3 text-start press "
                  >
                    <Initials name={p.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{t(p.name)}</span>
                      <span className="block text-xs text-muted-foreground">{accountOf(p)}</span>
                    </span>
                    <ChevronIcon className="size-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
              {list.length === 0 && (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  {t("No one matches that search.")}
                </li>
              )}
            </ul>
          </section>
        </div>
      )}

      {step === 1 && person && (
        // Fills the phone: the figure and the keys grow with the screen, and Continue stays by the thumb.
        <div
          key="s1"
          className="flex flex-1 flex-col justify-between gap-[clamp(0.5rem,1.6dvh,1rem)] [@media(max-height:600px)]:-mb-4"
        >
          <div className="flex items-center gap-3">
            <Initials name={person.name} />
            <p className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">
                <span className="font-normal text-muted-foreground">{t("To")} </span>
                {t(person.name)}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {accountOf(person)}
              </span>
            </p>
          </div>

          <Panel className="flex max-h-64 flex-1 flex-col items-center justify-center gap-[clamp(0rem,1dvh,0.75rem)] rounded-3xl px-4 py-1 text-center">
            <div className="flex h-16 items-baseline justify-center gap-2 rtl:flex-row-reverse">
              <span className="text-2xl font-semibold text-primary-muted">{currency()}</span>
              <input
                autoFocus
                aria-label={t("Amount")}
                dir="ltr"
                style={{ width: `${Math.max(1, amount.length) + 0.2}ch` }}
                inputMode="none"
                value={amount}
                onChange={(e) => {
                  const typed = westernDigits(e.target.value);
                  if (/^\d*\.?\d{0,3}$/.test(typed)) setAmount(typed);
                }}
                placeholder="0"
                className={cn(
                  "h-16 min-w-0 max-w-[260px] bg-transparent p-0 font-bold tabular-nums tracking-tight outline-none placeholder:text-primary-muted",
                  fontSize,
                )}
              />
            </div>
            <p
              aria-live="polite"
              className={cn(
                "rounded-full px-3 py-1 text-xs tabular-nums",
                overBalance
                  ? "bg-destructive-soft font-semibold text-destructive"
                  : "bg-primary-soft text-primary-foreground",
              )}
            >
              {t(overBalance ? "More than your balance of {amount}" : "Available: {amount}", {
                amount: money(balance),
              })}
            </p>
          </Panel>

          <div className="grid grid-cols-4 gap-2">
            {[...quickAmounts, balance].map((v, i) => {
              const max = i === quickAmounts.length;
              const picked = amount !== "" && numeric === v;
              return (
                <button
                  key={max ? "max" : v}
                  aria-label={max ? undefined : money(v)}
                  aria-pressed={picked}
                  onClick={() => setAmount(max ? balance.toFixed(3) : String(v))}
                  className={cn(
                    "press h-11 rounded-full text-sm font-bold tabular-nums",
                    picked ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent",
                  )}
                >
                  {max ? t("Max") : v}
                </button>
              );
            })}
          </div>

          <Keypad onKey={tapKey} className="max-h-80 flex-[1.4] auto-rows-[minmax(2.75rem,1fr)]" />

          <button
            disabled={!(numeric > 0) || overBalance}
            onClick={() => setStep(2)}
            className="btn-main group shrink-0"
          >
            {t("Continue")}
            <ButtonArrow />
          </button>
        </div>
      )}

      {step === 2 && person && (
        <div key="s2">
          <Panel className="p-5 text-center">
            <p className="text-sm text-primary-muted">{t("You're sending")}</p>
            <BigMoney value={numeric} className="mt-1" />
            <p className="mt-2 text-sm">
              <span className="text-primary-muted">{t("to")} </span>
              <span className="font-bold">{t(person.name)}</span>
            </p>
          </Panel>
          <Details>
            <DetailRow label={t("To account")}>{accountOf(person)}</DetailRow>
            <DetailRow label={t("From")}>{`${t("Business account")} ${ownAccount}`}</DetailRow>
            <DetailRow label={t("Arrives")}>{arrival}</DetailRow>
            <DetailRow label={t("Fee")}>{t("No fee")}</DetailRow>
          </Details>
          <input
            aria-label={t("Note (optional)")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("Add a note (optional)")}
            className="field mt-3"
          />
          <button onClick={() => setStep(3)} className="btn-main group mt-4">
            {t("Send {amount}", { amount: money(numeric) })}
            <ButtonArrow />
          </button>
        </div>
      )}

      {step === 4 && person && sent && (
        <div key="s4">
          <Panel className="py-8 text-center">
            <span className="animate-pop mx-auto grid size-16 place-items-center rounded-full bg-success text-success-foreground">
              <CheckIcon className="size-8" />
            </span>
            <h1 className="mt-5 text-xl font-bold">{t("Transfer sent")}</h1>
            <BigMoney value={numeric} className="mt-2" />
            <p className="mt-2 text-sm text-primary-muted">
              {t("is on its way to {name}", { name: t(person.name) })}
            </p>
          </Panel>
          <Details>
            <DetailRow label={t("To account")}>{accountOf(person)}</DetailRow>
            <DetailRow label={t("Arrives")}>{arrival}</DetailRow>
            {note && <DetailRow label={t("Note")}>{note}</DetailRow>}
          </Details>
          <Link to="/" className="btn-main group mt-5">
            {t("Done")}
            <ButtonArrow />
          </Link>
          <button onClick={() => void shareReceipt(sent)} className="btn-quiet mt-3">
            <ShareIcon /> {t("Share receipt")}
          </button>
          <button onClick={reset} className="mt-1 h-12 w-full rounded-full text-sm font-bold press">
            {t("Send another")}
          </button>
        </div>
      )}
    </div>
  );
}
