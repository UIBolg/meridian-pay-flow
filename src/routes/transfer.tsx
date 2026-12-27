import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRightIcon, CheckIcon, PersonIcon, PlusIcon, ShareIcon } from "@/components/icons";
import {
  BottomBar,
  AddButton,
  BackTitle,
  BigMoney,
  ButtonArrow,
  EmptyState,
  Initials,
  Keypad,
  PageTitle,
  Panel,
  PersonRow,
  SearchField,
  Sheet,
} from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import { PurposeChips } from "@/components/purpose-chips";
import { PinCheck } from "@/components/pin-check";
import { cn } from "@/lib/utils";
import { successFeedback, useBackButton } from "@/lib/native";
import {
  accountEnd,
  accountOf,
  CLIQ,
  lastSentTo,
  matches,
  sendMoney,
  useAccount,
  useOwner,
} from "@/lib/account";
import { amountOnly, currency, dayLabel, money, t, westernDigits } from "@/lib/i18n";
import { purposes, type Person, type Purpose, type Txn } from "@/lib/mock-data";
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

/** The part of the sentence that can be changed. */
function Blank({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      // The tap area is taller than the words.
      className="press relative min-w-0 max-w-full border-b-2 border-control/40 text-start font-bold break-words text-accent after:absolute after:inset-x-0 after:-inset-y-1.5 rtl:pb-2"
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

/** Who, how much, then one sentence to check: "Send Omar JD 45 for supplies". */
function TransferPage() {
  const { balance, people, recent, transactions } = useAccount();
  const owner = useOwner();
  const [adding, setAdding] = useState(false);
  const [sent, setSent] = useState<Txn | null>(null);
  const [step, setStep] = useState<Step>("who");
  /** Where to go back to when only the person is being changed. */
  const [changingFrom, setChangingFrom] = useState<Step | null>(null);
  const [pickingPurpose, setPickingPurpose] = useState(false);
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

  const back = () => {
    setPickingPurpose(false);
    setQuery("");
    setChangingFrom(null);
    setStep(changingFrom ?? (step === "ready" ? "amount" : "who"));
  };
  useBackButton(back, step === "amount" || step === "ready" || (!!changingFrom && !adding));

  const changePerson = () => {
    setPickingPurpose(false);
    setChangingFrom(step);
    setStep("who");
  };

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
    if (!changingFrom && p.id !== person?.id) {
      // Picked from the list, so nothing is left over from a transfer that was not finished.
      setAmount("");
      setNote("");
      setPurpose(p.purpose ?? null);
    } else if (!purpose || purpose === person?.purpose) {
      // What was picked by hand stays. What came with the last person goes.
      setPurpose(p.purpose ?? null);
    }
    setPerson(p);
    setQuery("");
    setStep(changingFrom ?? "amount");
    setChangingFrom(null);
  };

  /** The same person, amount and purpose as last time, ready to check. */
  const sendAgain = (p: Person, last: Txn) => {
    setPerson(p);
    setAmount(String(-last.amount));
    setPurpose(purposes.find((x) => x === last.category) ?? null);
    setStep(-last.amount > balance ? "amount" : "ready");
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

  const available = t("Available: {amount}", { amount: money(balance) });
  const instant = person?.bank === "Wared" || person?.bank === CLIQ;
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
      <div data-focus-flow className="flow">
        <Panel className="flex flex-1 flex-col justify-between gap-8 rounded-3xl p-6 short:gap-3 short:p-5">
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
      <div data-focus-flow className="flow">
        <BackTitle title={t("Enter amount")} onBack={back} />

        {/* Who gets the money, in full, so a wrong account is easy to spot. */}
        <button
          onClick={changePerson}
          className="press mt-4 shrink-0 rounded-3xl bg-card p-5 text-start shadow-card short:mt-3 short:px-4 short:py-3"
        >
          <span className="flex items-center gap-4">
            {person && (
              <Initials
                name={person.name}
                className="size-16 text-xl short:size-12 short:text-base"
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground short:sr-only">{t("To")}</span>
              <span className="line-clamp-2 text-xl font-bold break-words">
                {person && t(person.name)}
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
            <span className="mt-4 flex justify-between gap-4 border-t border-border pt-4 text-sm font-semibold short:hidden">
              <span>
                <span className="font-normal text-muted-foreground">{t("Arrives")}: </span>
                {arrival}
              </span>
              <span>{t("No fee")}</span>
            </span>
          )}
        </button>

        {/* The amount has this space to itself. A tap anywhere on it brings the cursor back. */}
        <label className="flex flex-1 flex-col items-center justify-center py-2 text-center">
          <span
            className={cn(
              "flex max-w-full items-baseline gap-2 font-bold rtl:flex-row-reverse",
              overBalance ? "text-destructive" : amount ? "text-accent" : "text-muted-foreground",
            )}
          >
            <span aria-hidden="true" className="text-2xl font-semibold">
              {currency()}
            </span>
            <span dir="ltr" className="flex min-w-0 items-center gap-0.5">
              <input
                autoFocus
                aria-label={t("Amount")}
                aria-invalid={overBalance}
                aria-describedby="amount-help"
                // Digits sit a little closer than their full width, and the dot is narrower.
                style={{
                  width: `${Math.max(1, amount.length) * 0.96 + (amount.includes(".") ? -0.55 : 0.04)}ch`,
                }}
                inputMode="none"
                value={amount}
                onChange={(e) => {
                  const typed = westernDigits(e.target.value);
                  if (/^\d*\.?\d{0,3}$/.test(typed)) setAmount(typed);
                }}
                placeholder="0"
                className={cn(
                  "peer h-16 min-w-0 max-w-[260px] bg-transparent p-0 tabular-nums tracking-tight caret-transparent outline-none placeholder:text-muted-foreground",
                  amount.length > 6 ? "text-4xl" : "text-6xl",
                )}
              />
              {/* The phone's own cursor is thin, black and taller than the digits. */}
              <span
                aria-hidden="true"
                className="invisible h-10 w-0.5 shrink-0 rounded-full bg-accent peer-focus:visible motion-safe:animate-blink"
              />
            </span>
          </span>
          <span
            id="amount-help"
            aria-live="polite"
            className={cn(
              "text-sm tabular-nums",
              overBalance ? "font-semibold text-destructive" : "text-muted-foreground",
            )}
          >
            {overBalance
              ? t("More than your balance of {amount}", { amount: money(balance) })
              : available}
          </span>
        </label>

        <Sheet>
          <div className="grid grid-cols-4 gap-2 tiny:hidden">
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
          <button disabled={!amountOk} onClick={() => setStep("ready")} className="btn-main group">
            {t("Continue")}
            <ButtonArrow />
          </button>
        </Sheet>
      </div>
    );

  if (step === "ready" && person)
    return (
      <div data-focus-flow className="flow">
        <BackTitle title={t("Review and send")} onBack={back} />

        <div className="my-auto py-6 short:py-1">
          <div className={cn(line, bigText)}>
            <span>{t("Send")}</span>
            <Blank label={t("To")} onClick={changePerson}>
              {t(person.name)}
            </Blank>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{accountOf(person)}</p>
          <div className={cn(line, bigText, "mt-4")}>
            <Blank label={t("Amount")} onClick={() => setStep("amount")}>
              <Sum value={amountOnly(numeric)} />
            </Blank>
          </div>
          {purpose ? (
            <div className={cn(line, bigText, "mt-4")}>
              <span>{t("for")}</span>
              <Blank label={t("Purpose")} onClick={() => setPickingPurpose(!pickingPurpose)}>
                {t(purpose)}
              </Blank>
            </div>
          ) : (
            <h2 className="mt-5 text-sm text-muted-foreground">{t("Purpose (optional)")}</h2>
          )}
          {(!purpose || pickingPurpose) && (
            <div className="mt-2">
              <PurposeChips
                oneRow
                value={purpose}
                onChange={(value) => {
                  setPurpose(value);
                  setPickingPurpose(false);
                }}
              />
            </div>
          )}
          <input
            aria-label={t("Note (optional)")}
            dir={note ? "auto" : undefined}
            value={note}
            maxLength={60}
            enterKeyHint="done"
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            placeholder={t("Add a note (optional)")}
            className="field mt-5"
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

  const addButton = <AddButton label={t("a person")} onClick={() => setAdding(true)} />;

  if (people.length === 0 && !changingFrom)
    return (
      <div className="flow gap-5">
        <PageTitle title={t("Send money")} detail={available} />
        <EmptyState
          icon={<PersonIcon className="size-7" />}
          title={t("Who do you pay?")}
          detail={t("Add someone once. After that, sending them money takes a few taps.")}
          action={t("Add a person")}
          onAction={() => setAdding(true)}
        />
      </div>
    );

  // The last person paid gets the most room. Everyone else is a name to tap.
  const latest = list.length > 1 && recent[0] === list[0]?.id ? list[0] : undefined;
  const others = latest ? list.slice(1) : list;
  const last = latest && !changingFrom && lastSentTo(latest, transactions);

  return (
    <div data-focus-flow={changingFrom ? "" : undefined} className="flow">
      <div className="space-y-5">
        {changingFrom ? (
          <div>
            <BackTitle title={t("Change person")} onBack={back} />
            {numeric > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                {t("The amount stays {amount}", { amount: money(numeric) })}
              </p>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <PageTitle title={t("Send money")} detail={available} />
            {addButton}
          </div>
        )}

        <SearchField
          value={query}
          onChange={setQuery}
          label={t("Search people")}
          placeholder={t("Search name or bank")}
        />

        {search ? (
          list.length > 0 ? (
            <ul className="divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
              {list.map((p) => (
                <li key={p.id}>
                  <PersonRow person={p} onClick={() => select(p)} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="pt-3 text-center">
              <p className="text-sm text-muted-foreground">{t("No one matches that search.")}</p>
              <button onClick={() => setAdding(true)} className="btn-quiet mt-4 px-5">
                <PlusIcon />
                <span className="truncate">{t("Add “{name}”", { name: query.trim() })}</span>
              </button>
            </div>
          )
        ) : (
          <>
            {latest && (
              <section className="rounded-2xl bg-card p-5 shadow-card">
                <button
                  onClick={() => select(latest)}
                  className="press flex w-full items-center gap-4 text-start"
                >
                  <Initials name={latest.name} className="size-14 text-base" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-xl font-bold break-words">
                      {t(latest.name)}
                    </span>
                    <span className="block break-words text-sm text-muted-foreground">
                      {accountOf(latest)}
                    </span>
                  </span>
                  <ArrowRightIcon className="size-5 shrink-0 text-accent" />
                </button>
                {last && (
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
                    <p className="min-w-0 text-sm">
                      <span className="block text-xs text-muted-foreground">
                        {t("Last time")} · {dayLabel(last.day)}
                      </span>
                      <span className="font-semibold tabular-nums">{money(-last.amount)}</span>
                    </p>
                    <button
                      onClick={() => sendAgain(latest, last)}
                      className={cn(chip, "shrink-0 bg-accent-soft text-accent")}
                    >
                      {t("Send again")}
                    </button>
                  </div>
                )}
              </section>
            )}

            <section>
              <div className="flex h-11 items-center justify-between gap-3">
                <h2 className="text-base font-bold">{t(latest ? "Everyone else" : "People")}</h2>
                {/* Leaving here would lose the amount. */}
                {!changingFrom && (
                  <Link
                    to="/people"
                    className="press -me-3 grid h-11 place-items-center px-3 text-sm font-semibold text-accent"
                  >
                    {t("Edit people")}
                  </Link>
                )}
              </div>
              <ul className="mt-1 flex flex-wrap gap-2">
                {others.map((p) => (
                  <li key={p.id} className="max-w-full">
                    <button
                      onClick={() => select(p)}
                      className="press flex h-12 max-w-full items-center gap-2 rounded-full bg-card ps-1.5 pe-4 text-sm font-semibold shadow-card"
                    >
                      <Initials name={p.name} className="size-9" />
                      <span className="truncate">{t(p.name)}</span>
                      {/* Only when two people have the same name. */}
                      {people.some((x) => x.id !== p.id && x.name === p.name) && (
                        <span className="shrink-0 text-xs font-normal text-muted-foreground">
                          {accountEnd(p)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
      {changingFrom && (
        <BottomBar>
          <button onClick={() => setAdding(true)} className="btn-form">
            <PlusIcon /> {t("Add a person")}
          </button>
        </BottomBar>
      )}
    </div>
  );
}
