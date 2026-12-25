import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  DeleteIcon,
  SearchIcon,
} from "@/components/icons";
import { ButtonArrow, Initials, Panel } from "@/components/kit";
import { cn } from "@/lib/utils";
import { successFeedback, tapFeedback, useBackButton } from "@/lib/native";
import { sendMoney, useAccount } from "@/lib/account";
import { allRecipients, money, recentRecipients, type Person } from "@/lib/mock-data";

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

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-2.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="truncate font-semibold">{children}</dd>
    </div>
  );
}

const chip =
  "press h-11 rounded-full bg-card px-4 text-sm font-semibold shadow-card active:bg-accent-soft";

function TransferPage() {
  const { balance } = useAccount();
  const [step, setStep] = useState(0);
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState<Person | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const search = query.trim().toLowerCase();
  const list = useMemo(
    () =>
      allRecipients
        .filter((p) => (p.name + p.bank).toLowerCase().includes(search))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [search],
  );

  const numeric = Number(amount || 0);
  const fontSize = amount.length > 6 ? "text-4xl" : "text-6xl";

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step]);

  useBackButton(() => setStep(step - 1), step === 1 || step === 2);

  const reset = () => {
    setStep(0);
    setPerson(null);
    setAmount("");
    setNote("");
    setQuery("");
  };

  const select = (p: Person) => {
    setPerson(p);
    setStep(1);
  };

  const confirm = () => {
    if (!person) return;
    sendMoney(person, numeric, note);
    successFeedback();
    setStep(3);
  };

  const tapKey = (key: string) => {
    tapFeedback();
    setAmount((prev) => {
      if (key === "back") return prev.slice(0, -1);
      if (key === ".") return prev.includes(".") ? prev : prev === "" ? "0." : prev + ".";
      const decimals = prev.split(".")[1];
      if (decimals !== undefined && decimals.length >= 2) return prev;
      return prev === "0" ? key : prev + key;
    });
  };

  const arrival = person?.bank.startsWith("Wared") ? "Instant" : "1–2 business days";
  const overBalance = numeric > balance;

  return (
    <div data-focus-flow={step > 0 || undefined}>
      {step < 3 && (
        <header className="mb-4">
          <div className="flex h-11 items-center gap-3">
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                aria-label="Back"
                className="press grid size-11 place-items-center rounded-full bg-card shadow-card"
              >
                <ArrowLeftIcon />
              </button>
            )}
            <h1 className="flex-1 text-xl font-bold">{steps[step]}</h1>
            <span className="text-xs text-muted-foreground">
              Step {step + 1} of {steps.length}
            </span>
          </div>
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
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search recipients"
              placeholder="Search name or bank"
              className="h-12 w-full rounded-full bg-card pl-12 pr-12 text-base shadow-card outline-none ring-accent transition-shadow duration-150 focus:ring-2"
            />
            {query && (
              <button
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="press absolute right-0.5 top-0.5 grid size-11 place-items-center rounded-full text-muted-foreground"
              >
                <CloseIcon className="size-4" />
              </button>
            )}
          </div>

          {!search && (
            <section className="mt-6">
              <h2 className="text-base font-bold">Recent</h2>
              <div className="mt-3 flex justify-between">
                {recentRecipients.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => select(p)}
                    className="flex w-12 flex-col items-center gap-2 press min-[360px]:w-14"
                  >
                    <Initials className="size-12 text-sm min-[360px]:size-14 min-[360px]:text-base">
                      {p.initials}
                    </Initials>
                    <span className="w-full truncate text-center text-xs font-semibold">
                      {p.name.split(" ")[0]}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="mt-6">
            <h2 className="text-base font-bold">{search ? "Results" : "All recipients"}</h2>
            <ul className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
              {list.map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => select(p)}
                    className="flex w-full items-center gap-3 py-3 text-left press "
                  >
                    <Initials>{p.initials}</Initials>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      <span className="block text-xs text-muted-foreground">{p.bank}</span>
                    </span>
                    <ChevronIcon className="size-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
              {list.length === 0 && (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  No recipients found.
                </li>
              )}
            </ul>
          </section>
        </div>
      )}

      {step === 1 && person && (
        <div key="s1">
          <Panel className="p-4 text-center">
            <p className="truncate text-sm">
              <span className="text-primary-muted">To </span>
              <span className="font-bold">{person.name}</span>
            </p>
            <div className="mt-1 flex h-16 items-center justify-center">
              <span className={cn("font-bold text-primary-muted", fontSize)}>$</span>
              <input
                autoFocus
                aria-label="Amount"
                style={{ width: `${Math.max(1, amount.length) + 0.2}ch` }}
                inputMode="none"
                value={amount}
                onChange={(e) => {
                  if (/^\d*\.?\d{0,2}$/.test(e.target.value)) setAmount(e.target.value);
                }}
                placeholder="0"
                className={cn(
                  "min-w-0 max-w-[260px] bg-transparent font-bold tabular-nums tracking-tight outline-none placeholder:text-primary-muted",
                  fontSize,
                )}
              />
            </div>
            <p
              aria-live="polite"
              className={cn("text-xs", overBalance ? "font-semibold" : "text-primary-muted")}
            >
              {overBalance ? "More than your balance of " : "Available: "}
              {money(balance)}
            </p>
          </Panel>

          <div className="mt-4 flex justify-center gap-2">
            {[50, 100, 250].map((v) => (
              <button key={v} onClick={() => setAmount(String(v))} className={chip}>
                ${v}
              </button>
            ))}
            <button onClick={() => setAmount(balance.toFixed(2))} className={chip}>
              Max
            </button>
          </div>

          <div className="mx-auto mt-2 grid max-w-[300px] grid-cols-3 gap-1">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => tapKey(k)}
                aria-label={k === "back" ? "Delete last digit" : `Enter ${k}`}
                className="flex h-11 items-center justify-center rounded-full text-xl font-semibold press active:bg-accent-soft"
              >
                {k === "back" ? <DeleteIcon className="size-6" /> : k}
              </button>
            ))}
          </div>

          <button
            disabled={!(numeric > 0) || overBalance}
            onClick={() => setStep(2)}
            className="btn-main group mt-3"
          >
            Continue
            <ButtonArrow />
          </button>
        </div>
      )}

      {step === 2 && person && (
        <div key="s2">
          <Panel className="p-5 text-center">
            <p className="text-sm text-primary-muted">You're sending</p>
            <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight">{money(numeric)}</p>
            <p className="mt-2 text-sm">
              <span className="text-primary-muted">to </span>
              <span className="font-bold">{person.name}</span>
            </p>
          </Panel>
          <dl className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 text-sm shadow-card">
            <DetailRow label="To account">{person.bank}</DetailRow>
            <DetailRow label="From">Checking •••• 4821</DetailRow>
            <DetailRow label="Arrives">{arrival}</DetailRow>
            <DetailRow label="Fee">No fee</DetailRow>
          </dl>
          <input
            aria-label="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note (optional)"
            className="mt-3 h-11 w-full rounded-full bg-card px-5 text-base shadow-card outline-none ring-accent transition-shadow duration-150 focus:ring-2"
          />
          <button onClick={confirm} className="btn-main group mt-4">
            Send {money(numeric)}
            <ButtonArrow />
          </button>
        </div>
      )}

      {step === 3 && person && (
        <div key="s3">
          <Panel className="py-8 text-center">
            <span className="animate-pop mx-auto grid size-16 place-items-center rounded-full bg-success text-success-foreground">
              <CheckIcon className="size-8" />
            </span>
            <h1 className="mt-5 text-xl font-bold">Transfer sent</h1>
            <p className="mt-2 text-4xl font-bold tabular-nums tracking-tight">{money(numeric)}</p>
            <p className="mt-2 text-sm text-primary-muted">is on its way to {person.name}</p>
          </Panel>
          <dl className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 text-sm shadow-card">
            <DetailRow label="To account">{person.bank}</DetailRow>
            <DetailRow label="Arrives">{arrival}</DetailRow>
            {note && <DetailRow label="Note">{note}</DetailRow>}
          </dl>
          <Link to="/" className="btn-main group mt-5">
            Done
            <ButtonArrow />
          </Link>
          <button onClick={reset} className="mt-1 h-12 w-full rounded-full text-sm font-bold press">
            Send another
          </button>
        </div>
      )}
    </div>
  );
}
