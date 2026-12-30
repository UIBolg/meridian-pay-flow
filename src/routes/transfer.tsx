import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ChevronIcon,
  CloseIcon,
  PersonIcon,
  PlusIcon,
  ShareIcon,
  SpinnerIcon,
  WalletIcon,
} from "@/components/icons";
import {
  BottomBar,
  DetailRow,
  Details,
  AddRow,
  BackTitle,
  BigMoney,
  EmptyState,
  Initials,
  Keypad,
  PageTitle,
  Panel,
  PersonRow,
  PopUp,
  SearchField,
  Sheet,
  Title,
} from "@/components/kit";
import { SuccessPanel } from "@/components/form-parts";
import { PersonForm } from "@/components/person-form";
import { PurposeChips } from "@/components/purpose-chips";
import { OwnerCheck } from "@/components/owner-check";
import { PinCheck } from "@/components/pin-check";
import { cn } from "@/lib/utils";
import { successFeedback, useBackButton } from "@/lib/native";
import {
  accountOf,
  isInstant,
  lastSentTo,
  matches,
  sendMoney,
  useAccount,
  useOwner,
} from "@/lib/account";
import { currency, dayLabel, money, t, westernDigits } from "@/lib/i18n";
import { purposes, type Person, type Purpose, type Txn } from "@/lib/mock-data";
import { formProblem } from "@/lib/form";
import { shareReceipt } from "@/lib/share";
import type { Problem } from "@/lib/user";

export const Route = createFileRoute("/transfer")({
  head: () => ({
    meta: [
      { title: "Send Money — Wared" },
      {
        name: "description",
        content:
          "Send money instantly to saved recipients with Wared: pick a contact, set an amount, confirm.",
      },
      { property: "og:title", content: "Send Money — Wared" },
      {
        property: "og:description",
        content: "Pick a contact, type the amount and check it before it goes.",
      },
    ],
  }),
  component: TransferPage,
});

/** Added to the amount with one tap. */
const quickAmounts = [5, 10, 50];

type Step = "who" | "amount" | "ready" | "pin" | "sending" | "failed" | "sent";

/** Up to 999,999 dinars and three decimals. */
const AMOUNT = /^\d{0,6}(\.\d{0,3})?$/;

const chip = "press h-11 rounded-full px-4 text-sm font-bold tabular-nums";

/** Who, how much, then everything on one screen to check. */
function TransferPage() {
  const { balance, people, recent, transactions } = useAccount();
  const owner = useOwner();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  /** The contact that was tapped, and the one being edited. */
  const [opened, setOpened] = useState<Person | null>(null);
  const [editing, setEditing] = useState<Person | null>(null);
  /** A client from an invoice has no account yet. It is asked for before the amount. */
  const [toPay, setToPay] = useState<Person | null>(null);
  const [sent, setSent] = useState<Txn | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [step, setStep] = useState<Step>("who");
  /** Where to go back to when only the person is being changed. */
  const [changingFrom, setChangingFrom] = useState<Step | null>(null);
  /** Asking for Face ID or a fingerprint. The PIN is only the backup. */
  const [confirming, setConfirming] = useState(false);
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
  }, [step, adding, editing, toPay]);

  const back = () => {
    setPickingPurpose(false);
    setQuery("");
    setChangingFrom(null);
    setStep(changingFrom ?? (step === "ready" ? "amount" : "who"));
  };
  useBackButton(back, step === "amount" || step === "ready" || (!!changingFrom && !adding));
  // The money is moving, so there is nothing to go back to until the answer comes.
  useBackButton(() => {}, step === "sending");
  useBackButton(() => setStep("ready"), step === "failed");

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
    if (!p.bank) return setToPay(p);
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
    setNote("");
    setStep(-last.amount > balance ? "amount" : "ready");
  };

  const confirm = async () => {
    if (!person) return;
    setStep("sending");
    const answer = await sendMoney(person, numeric, purpose, note);
    if ("problem" in answer) {
      setProblem(answer.problem);
      setStep("failed");
      return;
    }
    setSent(answer.txn);
    successFeedback();
    setStep("sent");
  };

  const tapKey = (key: string) => {
    setAmount((prev) => {
      if (key === "back") return prev.slice(0, -1);
      const next = key === "." ? (prev || "0") + "." : prev === "0" ? key : prev + key;
      return AMOUNT.test(next) ? next : prev;
    });
  };

  // Whole fils, so 0.1 and 0.2 make 0.3.
  const add = (value: number) => {
    const next = String((Math.round(numeric * 1000) + value * 1000) / 1000);
    if (AMOUNT.test(next)) setAmount(next);
  };

  const available = t("Available: {amount}", { amount: money(balance) });
  const instant = !!person && isInstant(person);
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

  if (toPay)
    return (
      <PersonForm
        toPay
        person={toPay}
        onBack={() => setToPay(null)}
        onSaved={(p) => {
          setToPay(null);
          select(p);
        }}
      />
    );

  if (editing)
    return (
      <PersonForm
        person={editing}
        onBack={() => setEditing(null)}
        onSaved={(p) => {
          if (p.id === person?.id) setPerson(p);
          toast(t("{name} saved", { name: t(p.name) }));
          setEditing(null);
        }}
      />
    );

  if (step === "pin" && person)
    return (
      <PinCheck
        about={
          <div className="flex items-center gap-3 rounded-2xl bg-card px-5 py-3 shadow-card">
            <Initials name={person.name} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold break-words">{t(person.name)}</span>
              <span className="block text-sm text-muted-foreground">{accountOf(person)}</span>
            </span>
            <span className="shrink-0 text-base font-bold tabular-nums">{money(numeric)}</span>
          </div>
        }
        onPass={() => void confirm()}
        onBack={() => setStep("ready")}
      />
    );

  if (step === "sending" && person)
    return (
      <div data-focus-flow className="flow text-center">
        <div role="status" className="my-auto px-4">
          <SpinnerIcon className="mx-auto size-12 animate-spin text-accent motion-reduce:animate-none" />
          <Title className="mt-5 text-xl">
            {t("Sending {amount}", { amount: money(numeric) })}
          </Title>
          <p className="mt-2 text-sm break-words text-muted-foreground">
            {t("To {name}. This can take a few seconds.", { name: t(person.name) })}
          </p>
        </div>
      </div>
    );

  if (step === "failed" && person)
    return (
      <div data-focus-flow className="flow">
        <div role="alert" className="my-auto px-4 py-5 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-destructive-soft text-destructive">
            <CloseIcon className="size-8" />
          </span>
          <Title className="mt-5 text-xl">{t("Money not sent")}</Title>
          <p className="mt-2 text-sm text-balance text-muted-foreground">{formProblem(problem)}</p>
          <p className="mt-2 text-sm font-semibold text-balance">
            {t("{amount} is still in your account.", { amount: money(numeric) })}
          </p>
        </div>
        <BottomBar>
          <button onClick={() => setStep("ready")} className="btn-quiet">
            {t("Back to the review")}
          </button>
          <button onClick={() => void confirm()} className="btn-form mt-3">
            {t("Try again")}
          </button>
        </BottomBar>
      </div>
    );

  if (step === "sent" && person && sent)
    return (
      <div data-focus-flow className="flow">
        <SuccessPanel
          title={t("Transfer sent")}
          detail={t(instant ? "{name} has the money now" : "The money is on its way to {name}", {
            name: t(person.name),
          })}
        >
          <BigMoney value={numeric} className="mt-3" />
        </SuccessPanel>
        <Details>
          <DetailRow label={t("To account")}>{accountOf(person)}</DetailRow>
          <DetailRow label={t("Arrives")}>{arrival}</DetailRow>
          {purpose && <DetailRow label={t("Purpose")}>{t(purpose)}</DetailRow>}
          {note.trim() && (
            <DetailRow label={t("Note")}>
              <bdi>{note.trim()}</bdi>
            </DetailRow>
          )}
          <DetailRow label={t("Your balance now")}>{money(balance)}</DetailRow>
        </Details>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button onClick={() => void shareReceipt(sent)} className="btn-quiet px-2 text-sm">
            <ShareIcon /> {t("Share receipt")}
          </button>
          <button onClick={reset} className="btn-quiet px-2 text-sm">
            {t("Send another")}
          </button>
        </div>
        <BottomBar>
          <Link to="/" className="btn-form">
            {t("Done")}
          </Link>
        </BottomBar>
      </div>
    );

  if (step === "amount")
    return (
      <div data-focus-flow className="flow">
        <BackTitle title={t("Enter amount")} onBack={back} />

        {/* Who gets the money, in full, so a wrong account is easy to spot. */}
        <button
          onClick={changePerson}
          className="press mt-4 shrink-0 rounded-2xl bg-card p-5 text-start shadow-card short:mt-3 short:px-4 short:py-3"
        >
          <span className="flex items-center gap-4">
            {person && (
              <Initials
                name={person.name}
                className="size-16 text-xl short:size-12 short:text-base"
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-muted-foreground short:sr-only">{t("To")}</span>
              <span className="line-clamp-2 text-xl font-bold break-words">
                {person && t(person.name)}
              </span>
              {person && (
                <span className="line-clamp-2 text-sm text-muted-foreground">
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
                  if (AMOUNT.test(typed)) setAmount(typed);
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
          <button disabled={!amountOk} onClick={() => setStep("ready")} className="btn-form">
            {t("Continue")}
          </button>
        </Sheet>
      </div>
    );

  if (step === "ready" && person)
    return (
      <div data-focus-flow className="flow">
        <BackTitle title={t("Review and send")} onBack={back} />

        <Panel className="mt-4 py-6 text-center">
          <p className="text-sm text-primary-muted">{t("You're sending")}</p>
          <BigMoney value={numeric} className="mt-1" />
        </Panel>

        <div className="mt-3 rounded-2xl bg-card px-5 shadow-card">
          <PersonRow
            person={person}
            onClick={changePerson}
            aside={<span className="text-sm font-semibold text-accent">{t("Change")}</span>}
          />
          <dl className="divide-y divide-border border-t border-border text-sm">
            <DetailRow label={t("Arrives")}>{arrival}</DetailRow>
            <DetailRow label={t("Fee")}>{t("No fee")}</DetailRow>
            <DetailRow label={t("From")}>
              {t("Business account")} <span className="whitespace-nowrap">•••• {owner.last4}</span>
            </DetailRow>
          </dl>
          <button
            aria-expanded={pickingPurpose}
            onClick={() => setPickingPurpose(!pickingPurpose)}
            className="press flex h-12 w-full items-center gap-2 border-t border-border text-sm"
          >
            <span className="flex-1 text-start text-muted-foreground">
              {t(purpose ? "Purpose" : "Purpose (optional)")}
            </span>
            <span className={cn("font-semibold", !purpose && "text-accent")}>
              {t(purpose ?? "Choose")}
            </span>
            <ChevronIcon
              className={cn(
                "size-4 text-muted-foreground transition-transform",
                pickingPurpose ? "-rotate-90" : "rotate-90",
              )}
            />
          </button>
          {pickingPurpose && (
            <div className="pb-4">
              <PurposeChips
                inCard
                value={purpose}
                onChange={(value) => {
                  setPurpose(value);
                  setPickingPurpose(false);
                }}
              />
            </div>
          )}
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
          className="field mt-3 shrink-0"
        />
        <BottomBar>
          <button onClick={() => setConfirming(true)} className="btn-form">
            {t("Send {amount}", { amount: money(numeric) })}
          </button>
        </BottomBar>
        <OwnerCheck
          open={confirming}
          detail={t("{amount} to {name}", { amount: money(numeric), name: t(person.name) })}
          onClose={() => setConfirming(false)}
          onPass={() => {
            setConfirming(false);
            void confirm();
          }}
          onUsePin={() => {
            setConfirming(false);
            setStep("pin");
          }}
        />
      </div>
    );

  // While changing who gets the money, a tap picks them. Otherwise it asks what to do.
  const tap = (p: Person) => (changingFrom ? select(p) : setOpened(p));

  if (balance <= 0 && !changingFrom)
    return (
      <div className="flow gap-5">
        <PageTitle title={t("Send money")} detail={available} />
        <EmptyState
          icon={<WalletIcon className="size-7" />}
          title={t("No money to send yet")}
          detail={t("Share your account details with a client. You can send money once they pay.")}
          action={t("See account details")}
          onAction={() => void router.navigate({ to: "/account" })}
        />
      </div>
    );

  if (people.length === 0 && !changingFrom)
    return (
      <div className="flow gap-5">
        <PageTitle title={t("Send money")} detail={available} />
        <EmptyState
          icon={<PersonIcon className="size-7" />}
          title={t("Who do you pay?")}
          detail={t("Add someone once. After that, sending them money takes a few taps.")}
          action={t("Add a contact")}
          onAction={() => setAdding(true)}
        />
      </div>
    );

  // The last person paid gets the most room. Everyone else is in one list.
  const latest = list.length > 1 && recent[0] === list[0]?.id ? list[0] : undefined;
  const others = latest ? list.slice(1) : list;
  const last = latest && !changingFrom && lastSentTo(latest, transactions);

  return (
    <div data-focus-flow={changingFrom ? "" : undefined} className="flow">
      <div className="space-y-5">
        {changingFrom ? (
          <div>
            <BackTitle title={t("Change contact")} onBack={back} />
            {numeric > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                {t("The amount stays {amount}", { amount: money(numeric) })}
              </p>
            )}
          </div>
        ) : (
          <PageTitle title={t("Send money")} detail={available} />
        )}

        <SearchField
          value={query}
          onChange={setQuery}
          label={t("Search contacts")}
          placeholder={t("Search name or bank")}
        />

        {search ? (
          list.length > 0 ? (
            <ul className="divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
              {list.map((p) => (
                <li key={p.id}>
                  <PersonRow person={p} onClick={() => tap(p)} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="pt-3 text-center">
              <p className="text-sm text-muted-foreground">{t("No one matches that search.")}</p>
              <button onClick={() => setAdding(true)} className="btn-quiet mt-4">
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
                  onClick={() => tap(latest)}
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
                  <ChevronIcon className="size-4 shrink-0 text-muted-foreground" />
                </button>
                {last && (
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
                    <p className="min-w-0 text-base">
                      <span className="block text-sm text-muted-foreground">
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
              <h2 className="text-base font-bold">{t(latest ? "Other contacts" : "Contacts")}</h2>
              <ul className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
                {/* While changing who gets the money, this is the button at the bottom. */}
                {!changingFrom && (
                  <AddRow label={t("Add recipient")} onClick={() => setAdding(true)} />
                )}
                {others.map((p) => (
                  <li key={p.id}>
                    <PersonRow
                      person={p}
                      onClick={() => tap(p)}
                      aside={
                        isInstant(p) && (
                          <span className="shrink-0 text-sm text-muted-foreground">
                            {t("Instant")}
                          </span>
                        )
                      }
                    />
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
            <PlusIcon /> {t("Add a contact")}
          </button>
        </BottomBar>
      )}

      <PopUp title={opened ? t(opened.name) : ""} open={!!opened} onClose={() => setOpened(null)}>
        {opened && (
          <>
            <div className="flex items-center gap-4 px-1">
              <Initials name={opened.name} className="size-14 text-base" />
              <div className="min-w-0 flex-1">
                <p className="text-xl font-bold break-words">{t(opened.name)}</p>
                <p className="text-sm break-words text-muted-foreground">{accountOf(opened)}</p>
              </div>
            </div>
            <button
              onClick={() => {
                // The last message would cover the end of the form.
                toast.dismiss();
                setEditing(opened);
                setOpened(null);
              }}
              className="btn-quiet mt-6"
            >
              {t("Edit")}
            </button>
            <button
              onClick={() => {
                setOpened(null);
                select(opened);
              }}
              className="btn-form mt-3"
            >
              {t("Send money")}
            </button>
          </>
        )}
      </PopUp>
    </div>
  );
}
