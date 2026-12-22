import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronRight, Delete, Search } from "lucide-react";
import { GoldArrow, Panel } from "@/components/premium";
import { cn } from "@/lib/utils";
import { sendMoney, useAccount } from "@/lib/account";
import { allRecipients, money, recentRecipients, type Person } from "@/lib/mock-data";

export const Route = createFileRoute("/transfer")({
  head: () => ({
    meta: [
      { title: "Send Money — Central Bank" },
      {
        name: "description",
        content:
          "Send money instantly to saved recipients with Central Bank: pick a person, set an amount, confirm.",
      },
      { property: "og:title", content: "Send Money — Central Bank" },
      {
        property: "og:description",
        content: "A three-step transfer flow: recipient, amount, review and confirm.",
      },
    ],
  }),
  component: TransferPage,
});

const steps = ["Recipient", "Amount", "Review"];

function Avatar({ initials, gold }: { initials: string; gold?: boolean }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-bold",
        gold
          ? "size-14 bg-white/5 text-base text-champagne ring-1 ring-champagne/50"
          : "size-10 bg-accent-soft text-xs text-accent",
      )}
    >
      {initials}
    </span>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-2.5">
      <dt className="shrink-0 opacity-70">{label}</dt>
      <dd className="truncate font-semibold">{children}</dd>
    </div>
  );
}

const chip =
  "rounded-full bg-white/10 px-4 py-2 text-xs font-semibold transition-colors duration-150 hover:bg-white/20 active:text-champagne";

function TransferPage() {
  const { balance } = useAccount();
  const [step, setStep] = useState(0);
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState<Person | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const list = useMemo(
    () =>
      allRecipients.filter((p) =>
        (p.name + p.bank).toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [query],
  );

  const numeric = Number(amount || 0);
  const fontSize = amount.length > 7 ? "text-4xl" : amount.length > 6 ? "text-5xl" : "text-6xl";

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step]);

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
    setStep(3);
  };

  const tapKey = (key: string) => {
    setAmount((prev) => {
      if (key === "back") return prev.slice(0, -1);
      if (key === ".") return prev.includes(".") ? prev : prev === "" ? "0." : prev + ".";
      const decimals = prev.split(".")[1];
      if (decimals !== undefined && decimals.length >= 2) return prev;
      return prev === "0" ? key : prev + key;
    });
  };

  const arrival = person?.bank.startsWith("Central Bank") ? "Instant" : "1–2 business days";
  const overBalance = numeric > balance;

  return (
    <div className="space-y-5" data-focus-flow={step > 0 || undefined}>
      <Panel className="p-5">
        {step < 3 && (
          <>
            <div className="flex h-9 items-center gap-3">
              {step > 0 && (
                <button
                  onClick={() => setStep(step - 1)}
                  aria-label="Back"
                  className="grid size-9 place-items-center rounded-full bg-white/10 transition-colors duration-150 hover:bg-white/20"
                >
                  <ArrowLeft className="size-4" />
                </button>
              )}
              <h1 className="flex-1 text-xl font-extrabold">Send money</h1>
              <span className="text-xs font-semibold opacity-70">{steps[step]}</span>
            </div>
            <div
              role="progressbar"
              aria-label={`Step ${step + 1} of ${steps.length}: ${steps[step]}`}
              aria-valuemin={1}
              aria-valuemax={steps.length}
              aria-valuenow={step + 1}
              className="mt-4 flex gap-1.5"
            >
              {steps.map((label, i) => (
                <span
                  key={label}
                  className={cn(
                    "h-0.5 flex-1 rounded-full transition-colors duration-300",
                    i <= step ? "bg-champagne" : "bg-white/15",
                  )}
                />
              ))}
            </div>
          </>
        )}

        {step === 0 && (
          <div key="s0" className="animate-fade-up">
            <p className="mt-6 text-sm opacity-70">Available to send</p>
            <p className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight">
              {money(balance)}
            </p>

            <div className="relative mt-6">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 opacity-60" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search recipients"
                placeholder="Search name or bank"
                className="h-12 w-full rounded-full bg-white/10 pl-11 pr-4 text-base outline-none ring-champagne/60 transition-shadow duration-150 placeholder:text-white/60 focus:ring-1"
              />
            </div>

            <h2 className="mt-6 text-sm font-bold">Recent</h2>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {recentRecipients.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  onClick={() => select(p)}
                  className="flex min-w-0 flex-col items-center gap-2 transition-transform duration-150 active:scale-95"
                >
                  <Avatar initials={p.initials} gold />
                  <span className="w-full truncate text-center text-xs font-semibold">
                    {p.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && person && (
          <div key="s1" className="animate-fade-up">
            <p className="mt-5 truncate text-center text-sm">
              <span className="opacity-70">To </span>
              <span className="font-bold">{person.name}</span>
              <span className="opacity-70"> · {person.bank}</span>
            </p>

            <div className="mt-2 flex h-16 items-center justify-center">
              <span className={cn("font-extrabold text-champagne", fontSize)}>$</span>
              <input
                autoFocus
                aria-label="Amount"
                style={{ width: `${Math.max(1, amount.length) + 0.2}ch` }}
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  if (/^\d*\.?\d{0,2}$/.test(e.target.value)) setAmount(e.target.value);
                }}
                placeholder="0"
                className={cn(
                  "min-w-0 max-w-[260px] bg-transparent font-extrabold tabular-nums tracking-tight outline-none placeholder:text-white/30",
                  fontSize,
                )}
              />
            </div>
            <p
              aria-live="polite"
              className={cn(
                "mt-1 text-center text-xs",
                overBalance ? "font-semibold text-champagne" : "opacity-70",
              )}
            >
              {overBalance ? "More than your balance of " : "Available: "}
              {money(balance)}
            </p>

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

            <div className="mx-auto mt-4 grid max-w-[300px] grid-cols-3 gap-1">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => tapKey(k)}
                  aria-label={k === "back" ? "Delete last digit" : `Enter ${k}`}
                  className="flex h-11 items-center justify-center rounded-full text-xl font-semibold transition-colors duration-100 hover:bg-white/5 active:bg-white/15 active:text-champagne"
                >
                  {k === "back" ? <Delete className="size-5" /> : k}
                </button>
              ))}
            </div>
            <button
              disabled={!(numeric > 0) || overBalance}
              onClick={() => setStep(2)}
              className="btn-gold group mt-4"
            >
              Continue
              <GoldArrow />
            </button>
          </div>
        )}

        {step === 2 && person && (
          <div key="s2" className="animate-fade-up">
            <div className="mt-4 flex flex-col items-center text-center">
              <Avatar initials={person.initials} gold />
              <p className="mt-3 text-sm opacity-70">You're sending</p>
              <p className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight">
                {money(numeric)}
              </p>
              <p className="mt-2 text-sm">
                <span className="opacity-70">to </span>
                <span className="font-bold">{person.name}</span>
              </p>
              <p className="mt-0.5 text-xs opacity-70">{person.bank}</p>
            </div>
            <dl className="mt-4 divide-y divide-white/10 border-y border-white/10 text-sm">
              <DetailRow label="From">Checking •••• 4821</DetailRow>
              <DetailRow label="Arrives">{arrival}</DetailRow>
              <DetailRow label="Fee">No fee</DetailRow>
            </dl>

            <input
              aria-label="Note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note (optional)"
              className="mt-4 h-11 w-full rounded-full bg-white/10 px-5 text-base outline-none ring-champagne/60 transition-shadow duration-150 placeholder:text-white/60 focus:ring-1"
            />
            <button onClick={confirm} className="btn-gold group mt-4">
              Confirm transfer
              <GoldArrow />
            </button>
          </div>
        )}

        {step === 3 && person && (
          <div key="s3" className="animate-fade-up pt-8 text-center">
            <span className="gradient-champagne animate-pop mx-auto grid size-20 place-items-center rounded-full text-primary shadow-champagne">
              <Check className="size-9" strokeWidth={2.5} />
            </span>
            <h1 className="mt-6 text-xl font-extrabold">Transfer sent</h1>
            <p className="mt-3 text-4xl font-extrabold tabular-nums tracking-tight">
              {money(numeric)}
            </p>
            <p className="mt-2 text-sm opacity-70">is on its way to {person.name}</p>
            <dl className="mt-8 divide-y divide-white/10 border-y border-white/10 text-sm">
              <DetailRow label="To account">{person.bank}</DetailRow>
              <DetailRow label="Arrives">{arrival}</DetailRow>
              {note && <DetailRow label="Note">{note}</DetailRow>}
            </dl>
            <Link to="/" className="btn-gold group mt-6">
              Done
              <GoldArrow />
            </Link>
            <button
              onClick={reset}
              className="mt-2 h-12 w-full rounded-full text-sm font-bold transition-colors duration-150 hover:bg-white/10"
            >
              Send another
            </button>
          </div>
        )}
      </Panel>

      {step === 0 && (
        <section className="animate-fade-up rounded-2xl bg-card p-5 shadow-card">
          <h2 className="text-sm font-bold">All recipients</h2>
          <ul className="mt-1 divide-y divide-border">
            {list.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => select(p)}
                  className="flex w-full items-center gap-3 py-3 text-left transition-opacity duration-150 active:opacity-60"
                >
                  <Avatar initials={p.initials} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">{p.bank}</span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" />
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
      )}
    </div>
  );
}
