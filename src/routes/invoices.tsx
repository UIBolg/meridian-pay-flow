import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ChevronIcon, PlusIcon, ShareIcon } from "@/components/icons";
import {
  BackTitle,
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
import { createInvoice, owed, receivePayment, removeInvoice, useAccount } from "@/lib/account";
import { accountOf, dueDates, money, type Invoice, type Person } from "@/lib/mock-data";
import { successFeedback, useBackButton } from "@/lib/native";
import { shareInvoice } from "@/lib/share";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/invoices")({
  head: () => ({ meta: [{ title: "Invoices — Wared" }] }),
  component: InvoicesPage,
});

const statuses = {
  late: { label: "Late", className: "bg-destructive-soft text-destructive" },
  unpaid: { label: "Unpaid", className: "bg-accent-soft text-accent" },
  paid: { label: "Paid", className: "bg-success-soft text-success" },
};

function Status({ status }: { status: Invoice["status"] }) {
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", statuses[status].className)}>
      {statuses[status].label}
    </span>
  );
}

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
    .filter((i) => (i.status === "paid") === (filter === "paid"))
    .sort((a, b) => Number(b.status === "late") - Number(a.status === "late"));

  return (
    <div className="space-y-5">
      <PageTitle title="Invoices" detail="See who paid you and who didn't" />
      <Panel>
        <p className="text-sm text-primary-muted">Clients owe you</p>
        <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight">{money(total)}</p>
        <p className="mt-1 text-sm text-primary-muted">
          {count} not paid{late > 0 && ` · ${late} late`}
        </p>
        <button onClick={() => setView("new")} className="btn-main group mt-6">
          New invoice
          <span className="grid size-10 place-items-center rounded-full bg-accent-strong">
            <PlusIcon />
          </span>
        </button>
      </Panel>
      <Choices options={filters} value={filter} onChange={setFilter} />
      <ul className="divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((i) => (
          <li key={i.id}>
            <button
              onClick={() => setView(i.id)}
              className="press flex w-full items-center gap-3 py-3 text-left"
            >
              <Initials>{i.initials}</Initials>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{i.client}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {i.number} · Due {i.due}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="text-sm font-bold tabular-nums">{money(i.amount)}</span>
                <Status status={i.status} />
              </span>
            </button>
          </li>
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            {filter === "open" ? "Everyone has paid you." : "No paid invoices yet."}
          </li>
        )}
      </ul>
    </div>
  );
}

function InvoiceDetail({ invoice, onBack }: { invoice: Invoice; onBack: () => void }) {
  const paid = invoice.status === "paid";
  useBackButton(onBack, true);

  return (
    <div data-focus-flow>
      <BackTitle
        title={`Invoice ${invoice.number}`}
        onBack={onBack}
        aside={<Status status={invoice.status} />}
      />
      <Panel className="mt-4 py-7 text-center">
        <p className="text-sm text-primary-muted">{paid ? "Paid by" : "Waiting for"}</p>
        <p className="mt-1 truncate text-base font-bold">{invoice.client}</p>
        <p className="mt-3 text-4xl font-bold tabular-nums tracking-tight">
          {money(invoice.amount)}
        </p>
      </Panel>
      <Details>
        <DetailRow label="Work">{invoice.work}</DetailRow>
        <DetailRow label="Due">{invoice.due}</DetailRow>
        <DetailRow label={paid ? "Paid into" : "Pays into"}>Checking •••• 4821</DetailRow>
      </Details>

      {paid ? (
        <Link
          to="/payments"
          search={{ id: invoice.txnId }}
          className="press mt-3 flex items-center gap-3 rounded-2xl bg-success-soft px-5 py-4 text-sm"
        >
          <span className="flex-1">
            <span className="block font-semibold">Matched to a transfer</span>
            <span className="block text-xs">Tap to see the payment</span>
          </span>
          <ChevronIcon className="size-4" />
        </Link>
      ) : (
        <>
          <button onClick={() => void shareInvoice(invoice)} className="btn-main group mt-5">
            {invoice.status === "late" ? "Send a reminder" : "Send to client"}
            <span className="grid size-10 place-items-center rounded-full bg-accent-strong">
              <ShareIcon />
            </span>
          </button>
          <button
            onClick={() => {
              receivePayment(invoice);
              successFeedback();
              toast(`${invoice.client} paid invoice ${invoice.number}`);
            }}
            className="btn-quiet mt-3"
          >
            Demo: the client pays now
          </button>
          <button
            onClick={() => {
              const undo = removeInvoice(invoice.id);
              toast(`Invoice ${invoice.number} deleted`, {
                action: { label: "Undo", onClick: undo },
              });
              onBack();
            }}
            className="press mt-1 h-12 w-full rounded-full text-sm font-bold text-destructive"
          >
            Delete invoice
          </button>
        </>
      )}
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
  const [due, setDue] = useState(dueDates[1]!.date);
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
        <BackTitle title="Who is it for?" onBack={leavePicker} />
        <ul className="mt-4 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
          <li>
            <button
              onClick={() => setPicking("new")}
              className="press flex w-full items-center gap-3 py-3 text-left text-sm font-semibold text-accent"
            >
              <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
                <PlusIcon />
              </span>
              Add a new client
            </button>
          </li>
          {[...people]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => pick(p)}
                  className="press flex w-full items-center gap-3 py-3 text-left"
                >
                  <Initials>{p.initials}</Initials>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name}</span>
                  <ChevronIcon className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
        </ul>
      </div>
    );

  const errors = {
    work: !work.trim() && "Say what the work was",
    amount: !(Number(amount) > 0) && "Enter an amount",
  };

  return (
    <form
      data-focus-flow
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (errors.work || errors.amount) return;
        onCreated(createInvoice(client, work.trim(), Number(amount), due).id);
      }}
    >
      <BackTitle title="New invoice" onBack={onBack} />
      <button
        type="button"
        onClick={() => setPicking("list")}
        className="press mt-4 flex w-full items-center gap-3 rounded-2xl bg-card px-5 py-3 text-left shadow-card"
      >
        <Initials>{client.initials}</Initials>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{client.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{accountOf(client)}</span>
        </span>
        <span className="text-sm font-semibold text-accent">Change</span>
      </button>
      <div className="mt-5 space-y-5">
        <Field
          label="Work"
          autoComplete="off"
          placeholder="For example, logo design"
          maxLength={60}
          value={work}
          onChange={(e) => setWork(e.target.value)}
          error={tried && errors.work}
        />
        <Field
          label="Amount in dollars"
          autoComplete="off"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(e) => {
            if (/^\d{0,7}(\.\d{0,2})?$/.test(e.target.value)) setAmount(e.target.value);
          }}
          error={tried && errors.amount}
        />
        <div>
          <p className="mb-2 text-sm font-semibold">Due in</p>
          <Choices
            options={dueDates.map((d) => ({ label: d.label, value: d.date }))}
            value={due}
            onChange={setDue}
          />
        </div>
      </div>
      <button type="submit" className="btn-main group mt-7">
        Create invoice
        <ButtonArrow />
      </button>
    </form>
  );
}
