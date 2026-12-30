import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  CardIcon,
  ChevronIcon,
  EyeIcon,
  EyeOffIcon,
  InvoiceIcon,
  PlusIcon,
} from "@/components/icons";
import { GetApp } from "@/components/get-app";
import {
  BigMoney,
  ButtonArrow,
  Initials,
  PageTitle,
  Panel,
  Progress,
  Section,
  TxnRow,
} from "@/components/kit";
import { limitUsed, owed, useAccount, useOwner, weekOf } from "@/lib/account";
import { amountOnly, formatDate, greeting, isArabic, money, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Wared" },
      {
        name: "description",
        content: "See your Wared balance, cards, weekly spending and recent transactions.",
      },
      { property: "og:title", content: "Wared" },
      {
        property: "og:description",
        content: "Balance, cards, spending insights and recent activity at a glance.",
      },
    ],
  }),
  component: Dashboard,
});

function weekday(day: string, size: "short" | "long") {
  const date = new Date(`${day}T12:00`);
  // Arabic has no short weekday names that fit under a bar, only single letters.
  const weekday = size === "short" && isArabic() ? "narrow" : size;
  return formatDate(date, { weekday });
}

function Dashboard() {
  const { balance, transactions, cards, invoices } = useAccount();
  const owner = useOwner();
  const waiting = owed(invoices);
  const isNew = transactions.length === 0 && !invoices.some((i) => i.sent);
  const weekly = weekOf(transactions);
  const weekTotal = weekly.reduce((sum, w) => sum + w.amount, 0);
  const weekMax = Math.max(...weekly.map((w) => w.amount)) || 1;
  const highest = weekly.find((w) => w.amount === weekMax)?.day;
  const [hidden, setHidden] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const picked = weekly.find((w) => w.day === day);
  const nearLimit = cards.filter((c) => limitUsed(c, transactions) > 90);

  return (
    <div className="space-y-5">
      <GetApp />

      <div className="flex items-center justify-between gap-3">
        <PageTitle
          title={greeting(t(owner.name).split(" ")[0] ?? "")}
          detail={formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" })}
        />
        <Link to="/settings" className="press shrink-0 rounded-full">
          <span className="sr-only">{t("Open settings")}</span>
          <Initials
            name={owner.name}
            className="size-11 bg-primary text-sm text-primary-foreground"
          />
        </Link>
      </div>

      <Panel>
        <p className="text-sm text-primary-muted">{t("Total balance")}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          {hidden ? (
            <p className="text-4xl font-bold tracking-tight max-[359px]:text-3xl">••••••</p>
          ) : (
            <BigMoney value={balance} />
          )}
          <button
            aria-label={t(hidden ? "Show balance" : "Hide balance")}
            onClick={() => setHidden((v) => !v)}
            className="press grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft"
          >
            {hidden ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        <Link
          to="/account"
          className="press -mb-2 flex min-h-11 w-fit items-center gap-1 text-sm text-primary-muted"
        >
          <span>
            {t("Account details")} · <bdi className="whitespace-nowrap">•••• {owner.last4}</bdi>
          </span>
          <ChevronIcon className="size-4" />
        </Link>
        {balance > 0 ? (
          <>
            <Link to="/transfer" className="btn-main group mt-6">
              {t("Send money")}
              <ButtonArrow />
            </Link>
            {/* Quieter than "Send money", in the same shape. */}
            <Link
              to="/invoices"
              search={{ id: "new" }}
              className="press mt-3 flex h-14 items-center justify-between rounded-full bg-primary-soft ps-6 pe-2 text-base font-bold"
            >
              {t("New invoice")}
              <span className="grid size-10 place-items-center">
                <PlusIcon />
              </span>
            </Link>
          </>
        ) : (
          // Nothing to send yet. A new account has its own first steps below.
          !isNew && (
            <Link to="/invoices" search={{ id: "new" }} className="btn-form mt-6">
              <PlusIcon /> {t("New invoice")}
            </Link>
          )
        )}
      </Panel>

      {isNew && <FirstSteps />}

      {(waiting.count > 0 || nearLimit.length > 0) && (
        <div className="space-y-3">
          {waiting.count > 0 && (
            <Link
              to="/invoices"
              className="press flex items-center gap-3 rounded-2xl bg-card px-5 py-4 shadow-card"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                <InvoiceIcon />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  {t("Clients owe you {amount}", { amount: money(waiting.total) })}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {t("{n} not paid", { n: waiting.count })}
                  {waiting.late > 0 && ` · ${t("{n} late", { n: waiting.late })}`}
                </span>
              </span>
              <ChevronIcon className="size-4 text-muted-foreground" />
            </Link>
          )}

          {nearLimit.map((card) => (
            <Link
              key={card.id}
              to="/cards"
              search={{ id: card.id }}
              className="press flex items-center gap-3 rounded-2xl bg-card px-5 py-4 shadow-card"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive-soft text-destructive">
                <CardIcon />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {t("{name} is near its limit", { name: t(card.label) })}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {t("{n}% used", { n: limitUsed(card, transactions) })}
                  {card.frozen && ` · ${t("Frozen")}`}
                </span>
              </span>
              <ChevronIcon className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}

      {transactions.length > 0 && (
        <Section
          title={t("Spending")}
          aside={picked ? weekday(picked.day, "long") : t("Last 7 days")}
        >
          <p aria-live="polite" className="mt-1 text-2xl font-bold tabular-nums">
            {money(picked ? picked.amount : weekTotal)}
          </p>
          {weekTotal > 0 ? (
            <div className="mt-9 flex h-32">
              {weekly.map((w) => (
                <button
                  key={w.day}
                  aria-pressed={w.day === day}
                  onClick={() => setDay(w.day === day ? null : w.day)}
                  className="group relative flex flex-1 flex-col items-center gap-2 px-1"
                >
                  <span className="sr-only">{`${weekday(w.day, "long")}, ${money(w.amount)}`}</span>
                  <span className="flex w-full flex-1 items-end">
                    <span
                      className={cn(
                        "relative w-full rounded-t-md transition-colors duration-150",
                        w.day === day ? "bg-accent" : "bg-accent/55 group-active:bg-accent/75",
                      )}
                      style={{ height: `${(w.amount / weekMax) * 100}%` }}
                    >
                      {/* The highest day says how much, so the other bars have a scale. */}
                      {w.day === highest && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-full start-1/2 mb-1 w-max -translate-x-1/2 text-xs font-semibold tabular-nums rtl:translate-x-1/2"
                        >
                          {amountOnly(w.amount)}
                        </span>
                      )}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "text-xs",
                      w.day === day ? "font-bold text-accent" : "text-muted-foreground",
                    )}
                  >
                    {weekday(w.day, "short")}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Nothing spent in these 7 days.")}
            </p>
          )}
        </Section>
      )}

      {!isNew && (
        <Section
          title={t("Recent payments")}
          aside={
            transactions.length > 0 && (
              <Link
                to="/payments"
                className="press -my-3 -me-3 grid h-11 place-items-center px-3 text-sm font-semibold text-accent"
              >
                {t("See all")}
              </Link>
            )
          }
        >
          {transactions.length > 0 ? (
            <ul className="mt-2 divide-y divide-border">
              {transactions.slice(0, 6).map((x) => (
                <TxnRow key={x.id} txn={x} />
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              {t("No payments yet. They show here when a client pays you.")}
            </p>
          )}
        </Section>
      )}
    </div>
  );
}

/** The way from an empty account to the first payment. It goes away once an invoice is sent. */
function FirstSteps() {
  const { invoices, seenDetails } = useAccount();
  const draft = invoices.find((i) => !i.sent);
  return (
    <Section title={t("Get your first payment")}>
      <Progress
        className="mt-4"
        showNext
        steps={[
          {
            label: t("See your account details"),
            detail: t("Your CliQ name and IBAN"),
            done: seenDetails,
          },
          {
            label: t("Make an invoice"),
            detail: t("You add your client on the way"),
            done: !!draft,
          },
          {
            label: t("Send it to your client"),
            detail: t("They get a file that says how to pay"),
            done: false,
          },
        ]}
      />
      {!seenDetails ? (
        <Link to="/account" className="btn-form mt-5">
          {t("See account details")}
        </Link>
      ) : (
        <Link to="/invoices" search={{ id: draft?.id ?? "new" }} className="btn-form mt-5">
          {t(draft ? "Open your invoice" : "New invoice")}
        </Link>
      )}
    </Section>
  );
}
