import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckIcon, ChevronIcon, EyeIcon, PlusIcon, ShareIcon } from "@/components/icons";
import {
  BackTitle,
  BigMoney,
  ButtonArrow,
  Choices,
  DetailRow,
  Details,
  Field,
  Initials,
  PageTitle,
  Panel,
} from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import {
  accountOf,
  createInvoice,
  markSent,
  owed,
  receiveCliq,
  removeInvoice,
  statusOf,
  useAccount,
  useOwner,
} from "@/lib/account";
import { dayKey, dayLabel, money, t, westernDigits } from "@/lib/i18n";
import type { Invoice, Person } from "@/lib/mock-data";
import { successFeedback, useBackButton } from "@/lib/native";
import { shareInvoice } from "@/lib/share";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/invoices")({
  head: () => ({ meta: [{ title: "Invoices — Wared" }] }),
  component: InvoicesPage,
});

const statuses = {
  late: { label: "Late", className: "bg-destructive-soft text-destructive" },
  unpaid: { label: "Not paid", className: "bg-accent-soft text-accent" },
  paid: { label: "Paid", className: "bg-success-soft text-success" },
};

function Status({ status }: { status: ReturnType<typeof statusOf> }) {
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", statuses[status].className)}>
      {t(statuses[status].label)}
    </span>
  );
}

const dueIn = [
  { label: "7 days", value: "7" },
  { label: "14 days", value: "14" },
  { label: "30 days", value: "30" },
];

const filters = [
  { label: "Not paid", value: "open" },
  { label: "Paid", value: "paid" },
] as const;

function InvoicesPage() {
  const { invoices } = useAccount();
  const [filter, setFilter] = useState<"open" | "paid">("open");
  /** "new", an invoice id, or nothing for the list. */
  const [view, setView] = useState<string | null>(null);
  const open = invoices.find((i) => i.id === view);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [view]);

  if (view === "new") return <NewInvoice onBack={() => setView(null)} onCreated={setView} />;
  if (open) return <InvoiceDetail invoice={open} onBack={() => setView(null)} />;

  const { total, count, late } = owed(invoices);
  const list = invoices
    .filter((i) => !!i.txnId === (filter === "paid"))
    .sort((a, b) => Number(statusOf(b) === "late") - Number(statusOf(a) === "late"));

  return (
    <div className="space-y-5">
      <PageTitle title={t("Invoices")} detail={t("See who paid you and who didn't")} />
      <Panel>
        <p className="text-sm text-primary-muted">{t("Clients owe you")}</p>
        <BigMoney value={total} className="mt-1" />
        <p className="mt-1 text-sm text-primary-muted">
          {t("{n} not paid", { n: count })}
          {late > 0 && ` · ${t("{n} late", { n: late })}`}
        </p>
        <button onClick={() => setView("new")} className="btn-main group mt-6">
          {t("New invoice")}
          <span className="grid size-10 place-items-center rounded-full bg-accent-strong">
            <PlusIcon />
          </span>
        </button>
      </Panel>
      <Choices
        options={filters.map((f) => ({ ...f, label: t(f.label) }))}
        value={filter}
        onChange={setFilter}
      />
      <ul className="divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((i) => (
          <li key={i.id}>
            <button
              onClick={() => setView(i.id)}
              className="press flex w-full items-center gap-3 py-3 text-start"
            >
              <Initials name={i.client} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{t(i.client)}</span>
                <span className="block text-xs text-muted-foreground">
                  {i.number} · {t("Due {date}", { date: dayLabel(i.due) })}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="text-sm font-bold tabular-nums">{money(i.amount)}</span>
                <Status status={statusOf(i)} />
              </span>
            </button>
          </li>
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            {t(
              filter === "open"
                ? "Everyone has paid you."
                : "No paid invoices yet. They show here when a client pays.",
            )}
          </li>
        )}
      </ul>
    </div>
  );
}

function Progress({
  steps,
}: {
  steps: { label: string; detail?: string | undefined; done: boolean }[];
}) {
  return (
    <ol className="mt-3 rounded-2xl bg-card px-5 py-4 shadow-card">
      {steps.map((step, i) => (
        <li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && (
            <span
              className={cn(
                "absolute start-[11px] top-7 bottom-1 w-0.5 rounded-full",
                steps[i + 1]?.done ? "bg-success" : "bg-border",
              )}
            />
          )}
          <span
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-full",
              step.done ? "bg-success text-success-foreground" : "border-2 border-control",
            )}
          >
            {step.done && <CheckIcon className="size-4" />}
          </span>
          <span className="min-w-0 text-sm">
            <span className={cn("block font-semibold", !step.done && "text-muted-foreground")}>
              {step.label}
              <span className="sr-only">: {t(step.done ? "done" : "not yet")}</span>
            </span>
            {step.detail && (
              <span className="block text-xs text-muted-foreground">{step.detail}</span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

function InvoiceDetail({ invoice, onBack }: { invoice: Invoice; onBack: () => void }) {
  const [asClient, setAsClient] = useState(false);
  const owner = useOwner();
  const status = statusOf(invoice);
  const paid = status === "paid";
  useBackButton(onBack, true);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [asClient]);

  if (asClient) return <ClientView invoice={invoice} onClose={() => setAsClient(false)} />;

  return (
    <div data-focus-flow>
      <BackTitle
        title={t("Invoice {n}", { n: invoice.number })}
        onBack={onBack}
        aside={<Status status={status} />}
      />
      <Panel className="mt-4 py-6 text-center">
        <p className="text-sm text-primary-muted">{t(paid ? "Paid by" : "Waiting for")}</p>
        <p className="mt-1 truncate text-base font-bold">{t(invoice.client)}</p>
        <BigMoney value={invoice.amount} className="mt-2" />
      </Panel>

      {paid ? (
        <Link
          to="/payments"
          search={{ id: invoice.txnId }}
          className="press mt-3 flex items-center gap-3 rounded-2xl bg-success-soft px-5 py-4 text-sm"
        >
          <span className="flex-1">
            <span className="block font-semibold">{t("Matched to a CliQ transfer")}</span>
            <span className="block text-xs">{t("Tap to see the payment")}</span>
          </span>
          <ChevronIcon className="size-4" />
        </Link>
      ) : (
        <button
          onClick={() =>
            void shareInvoice(invoice, owner).then((shared) => shared && markSent(invoice.id))
          }
          className="btn-main group mt-3"
        >
          {t(status === "late" ? "Send a reminder" : "Send to client")}
          <span className="grid size-10 place-items-center rounded-full bg-accent-strong">
            <ShareIcon />
          </span>
        </button>
      )}

      <Progress
        steps={[
          { label: t("Created"), done: true },
          { label: t("Registered with JoFotara"), detail: t("Your tax invoice"), done: true },
          { label: t("Sent to the client"), done: !!invoice.sent },
          {
            label: t("Paid with CliQ"),
            detail: paid ? undefined : t("Changes to paid when the money arrives"),
            done: paid,
          },
        ]}
      />
      <Details>
        <DetailRow label={t("Work")}>{t(invoice.work)}</DetailRow>
        <DetailRow label={t("Due")}>{dayLabel(invoice.due)}</DetailRow>
        {paid ? (
          <DetailRow
            label={t("Paid into")}
          >{`${t("Business account")} •••• ${owner.last4}`}</DetailRow>
        ) : (
          <DetailRow label={t("Your CliQ name")}>{owner.cliqName}</DetailRow>
        )}
      </Details>

      {!paid && (
        <>
          <button onClick={() => setAsClient(true)} className="btn-quiet mt-5">
            <EyeIcon /> {t("See what the client sees")}
          </button>
          <button
            onClick={() => {
              const undo = removeInvoice(invoice.id);
              toast(t("Invoice {n} deleted", { n: invoice.number }), {
                action: { label: t("Undo"), onClick: undo },
              });
              onBack();
            }}
            className="press mt-1 h-12 w-full rounded-full text-sm font-bold text-destructive"
          >
            {t("Delete invoice")}
          </button>
        </>
      )}
      <p className="mt-3 text-center text-xs text-muted-foreground">
        {t("Demo: CliQ and JoFotara aren't connected yet.")}
      </p>
    </div>
  );
}

/** The page a client opens from the invoice. Paying here sends a CliQ transfer to this account. */
function ClientView({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const owner = useOwner();
  useBackButton(onClose, true);

  return (
    <div data-focus-flow>
      <BackTitle title={t("What the client sees")} onBack={onClose} />
      <Panel className="mt-4 py-6 text-center">
        <p className="text-sm text-primary-muted">
          {t("Invoice {n} from {name}", {
            n: invoice.number,
            name: t(owner.business ?? owner.name),
          })}
        </p>
        <BigMoney value={invoice.amount} className="mt-2" />
      </Panel>
      <Details>
        <DetailRow label={t("Work")}>{t(invoice.work)}</DetailRow>
        <DetailRow label={t("Due")}>{dayLabel(invoice.due)}</DetailRow>
        <DetailRow label={t("CliQ name")}>{owner.cliqName}</DetailRow>
        <DetailRow label={t("Note")}>{invoice.number}</DetailRow>
      </Details>
      <p className="mt-3 px-5 text-xs text-muted-foreground">
        {t("The note has the invoice number, so the app knows what was paid.")}
      </p>
      <button
        onClick={() => {
          receiveCliq(invoice.client, invoice.amount, String(invoice.number));
          successFeedback();
          onClose();
        }}
        className="btn-main group mt-5"
      >
        {t("Pay with CliQ")}
        <ButtonArrow />
      </button>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        {t("Demo: no real money moves.")}
      </p>
    </div>
  );
}

function NewInvoice({
  onBack,
  onCreated,
}: {
  onBack: () => void;
  onCreated: (id: string) => void;
}) {
  const { people } = useAccount();
  const [client, setClient] = useState<Person | null>(null);
  const [picking, setPicking] = useState<"list" | "new" | null>("list");
  const [work, setWork] = useState("");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("14");
  const [tried, setTried] = useState(false);
  const leavePicker = client ? () => setPicking(null) : onBack;
  useBackButton(picking ? leavePicker : onBack, picking !== "new");

  const pick = (p: Person) => {
    setClient(p);
    setPicking(null);
  };

  if (picking === "new") return <PersonForm onBack={() => setPicking("list")} onSaved={pick} />;

  if (picking === "list" || !client)
    return (
      <div data-focus-flow>
        <BackTitle title={t("Who is it for?")} onBack={leavePicker} />
        <ul className="mt-4 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
          <li>
            <button
              onClick={() => setPicking("new")}
              className="press flex w-full items-center gap-3 py-3 text-start text-sm font-semibold text-accent"
            >
              <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
                <PlusIcon />
              </span>
              {t("Add a new client")}
            </button>
          </li>
          {[...people]
            .sort((a, b) => t(a.name).localeCompare(t(b.name)))
            .map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => pick(p)}
                  className="press flex w-full items-center gap-3 py-3 text-start"
                >
                  <Initials name={p.name} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t(p.name)}</span>
                  <ChevronIcon className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
        </ul>
      </div>
    );

  const errors = {
    work: !work.trim() && t("Describe the work"),
    amount: !(Number(amount) > 0) && t("Enter an amount"),
  };

  return (
    <form
      data-focus-flow
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (errors.work || errors.amount) return;
        onCreated(createInvoice(client, work.trim(), Number(amount), dayKey(Number(due))).id);
      }}
    >
      <BackTitle title={t("New invoice")} onBack={onBack} />
      <button
        type="button"
        onClick={() => setPicking("list")}
        className="press mt-4 flex w-full items-center gap-3 rounded-2xl bg-card px-5 py-3 text-start shadow-card"
      >
        <Initials name={client.name} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{t(client.name)}</span>
          <span className="block truncate text-xs text-muted-foreground">{accountOf(client)}</span>
        </span>
        <span className="text-sm font-semibold text-accent">{t("Change")}</span>
      </button>
      <div className="mt-5 space-y-5">
        <Field
          label={t("Work")}
          autoComplete="off"
          placeholder={t("For example, logo design")}
          maxLength={60}
          value={work}
          onChange={(e) => setWork(e.target.value)}
          error={tried && errors.work}
        />
        <Field
          label={t("Amount in dinars")}
          autoComplete="off"
          inputMode="decimal"
          placeholder="0.000"
          value={amount}
          onChange={(e) => {
            const typed = westernDigits(e.target.value);
            if (/^\d{0,6}(\.\d{0,3})?$/.test(typed)) setAmount(typed);
          }}
          error={tried && errors.amount}
        />
        <div>
          <p className="mb-2 text-sm font-semibold">{t("Due in")}</p>
          <Choices
            options={dueIn.map((d) => ({ ...d, label: t(d.label) }))}
            value={due}
            onChange={setDue}
          />
        </div>
      </div>
      <button type="submit" className="btn-form mt-7">
        {t("Create invoice")}
      </button>
    </form>
  );
}
