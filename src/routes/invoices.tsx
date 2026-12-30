import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  CheckIcon,
  ChevronIcon,
  EyeIcon,
  PlusIcon,
  ShareIcon,
  SpinnerIcon,
  InvoiceIcon,
} from "@/components/icons";
import {
  BottomBar,
  BackTitle,
  BigMoney,
  Choices,
  DetailRow,
  EmptyState,
  Field,
  Initials,
  PageTitle,
  Panel,
  Progress,
  PersonRow,
  PopUp,
  SearchField,
} from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import {
  asSent,
  cancelInvoice,
  copyInvoice,
  isOpen,
  leftOf,
  markSent,
  match,
  matches,
  maybeFor,
  owed,
  paidOf,
  receiveCliq,
  removeDraft,
  saveDraft,
  statusOf,
  unmatched,
  useAccount,
  useOwner,
} from "@/lib/account";
import { dayLabel, money, t, westernDigits } from "@/lib/i18n";
import { invoiceFile, useInvoiceFile } from "@/lib/invoice-file";
import type { Invoice, Person } from "@/lib/mock-data";
import { successFeedback, useBackButton } from "@/lib/native";
import { shareInvoice } from "@/lib/share";
import { businessOf, isOffline } from "@/lib/user";
import { toastUndo } from "@/lib/undo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/invoices")({
  /** An invoice id, "new", or nothing for the list. */
  validateSearch: (search: Record<string, unknown>): { id?: string | undefined } =>
    typeof search["id"] === "string" ? { id: search["id"] } : {},
  head: () => ({ meta: [{ title: "Invoices — Wared" }] }),
  component: InvoicesPage,
});

const statuses = {
  draft: { label: "Draft", className: "bg-border text-foreground" },
  late: { label: "Late", className: "bg-destructive-soft text-destructive" },
  part: { label: "Part paid", className: "bg-accent-soft text-accent" },
  unpaid: { label: "Not paid", className: "bg-accent-soft text-accent" },
  paid: { label: "Paid", className: "bg-success-soft text-success" },
  cancelled: { label: "Cancelled", className: "bg-border text-foreground" },
};

function Status({ status }: { status: ReturnType<typeof statusOf> }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        statuses[status].className,
      )}
    >
      {t(statuses[status].label)}
    </span>
  );
}

const dueIn = [
  { label: "7 days", value: "7" },
  { label: "14 days", value: "14" },
  { label: "30 days", value: "30" },
];

const daysLabel = (days: number) => t(dueIn.find((d) => d.value === String(days))!.label);

const filters = [
  { label: "Not paid", value: "open" },
  { label: "Drafts", value: "draft" },
  { label: "Paid", value: "paid" },
] as const;
type Filter = (typeof filters)[number]["value"];

const listOf = (invoice: Invoice): Filter | "cancelled" => {
  const status = statusOf(invoice);
  return status === "draft" || status === "paid" || status === "cancelled" ? status : "open";
};

const emptyText = {
  open: "Nothing sent yet. An invoice shows here once you send it.",
  draft: "No drafts. An invoice stays here until you send it.",
  paid: "No paid invoices yet. They show here when a client pays.",
};

function InvoicesPage() {
  const { invoices } = useAccount();
  const { id: view } = Route.useSearch();
  const router = useRouter();
  const open = invoices.find((i) => i.id === view);
  // Someone who only has drafts starts there.
  const [filter, setFilter] = useState<Filter>(() =>
    invoices.length > 0 && invoices.every((i) => listOf(i) === "draft") ? "draft" : "open",
  );
  const show = (id: string, replace = false) =>
    void router.navigate({ to: "/invoices", search: { id }, replace });
  const back = () =>
    router.history.canGoBack()
      ? router.history.back({ ignoreBlocker: true })
      : void router.navigate({ to: "/invoices", search: {}, replace: true });

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [view]);

  // Going back shows the list that the invoice is in now, also after it was sent or paid.
  const inList = open && listOf(open);
  useEffect(() => {
    if (inList) setFilter(inList === "cancelled" ? "open" : inList);
  }, [inList]);

  if (view === "new")
    return <InvoiceForm onBack={back} onSaved={(draft) => show(draft.id, true)} />;
  if (open)
    return (
      <InvoiceDetail
        key={open.id}
        invoice={open}
        onBack={back}
        onCopy={() => {
          // The last message would cover the end of the draft.
          toast.dismiss();
          show(copyInvoice(open).id);
        }}
      />
    );

  if (invoices.length === 0)
    return (
      <div className="flow gap-5">
        <PageTitle title={t("Invoices")} detail={t("See who paid you and who didn't")} />
        <EmptyState
          icon={<InvoiceIcon className="size-7" />}
          title={t("Make your first invoice")}
          detail={t("Send it as a file. This screen shows who paid you and who is late.")}
          action={t("New invoice")}
          onAction={() => show("new")}
        />
      </div>
    );

  const { total, count, late } = owed(invoices);
  const list = invoices
    .filter((i) => listOf(i) === filter)
    .sort((a, b) => Number(statusOf(b) === "late") - Number(statusOf(a) === "late"));
  const cancelled = filter === "open" ? invoices.filter((i) => i.cancelled) : [];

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
        <button onClick={() => show("new")} className="btn-form mt-6">
          <PlusIcon /> {t("New invoice")}
        </button>
      </Panel>
      <Choices
        options={filters.map((f) => ({ ...f, label: t(f.label) }))}
        value={filter}
        onChange={setFilter}
      />
      <ul className="divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((i) => (
          <InvoiceRow key={i.id} invoice={i} onClick={() => show(i.id)} />
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            {t(
              filter === "open" && invoices.some((i) => statusOf(i) === "paid")
                ? "Everyone has paid you."
                : emptyText[filter],
            )}
          </li>
        )}
      </ul>
      {cancelled.length > 0 && (
        <section>
          <h2 className="text-base font-bold">{t("Cancelled")}</h2>
          <ul className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
            {cancelled.map((i) => (
              <InvoiceRow key={i.id} invoice={i} onClick={() => show(i.id)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** What is still to pay stands at the end, so an open list adds up to the total above it. */
function InvoiceRow({ invoice, onClick }: { invoice: Invoice; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className="press flex w-full items-center gap-3 py-3 text-start">
        <Initials name={invoice.client} />
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="min-w-0 flex-[1_1_5em]">
            <span className="line-clamp-2 text-base font-semibold break-words">
              {t(invoice.client)}
            </span>
            <span className="line-clamp-2 text-sm text-muted-foreground">
              {invoice.number && !invoice.cancelled
                ? `${invoice.number} · ${t("Due {date}", { date: dayLabel(invoice.due) })}`
                : [invoice.number, t(invoice.work)].filter(Boolean).join(" · ")}
            </span>
          </span>
          <span className="ms-auto flex flex-col items-end gap-1">
            <span className="text-base font-bold whitespace-nowrap tabular-nums max-[359px]:text-sm">
              {money(isOpen(invoice) ? leftOf(invoice) : invoice.amount)}
            </span>
            <Status status={statusOf(invoice)} />
          </span>
        </span>
      </button>
    </li>
  );
}

function InvoiceDetail({
  invoice,
  onBack,
  onCopy,
}: {
  invoice: Invoice;
  onBack: () => void;
  onCopy: () => void;
}) {
  const [view, setView] = useState<"file" | "edit" | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const account = useAccount();
  const owner = useOwner();
  const made = useInvoiceFile(invoice, owner);
  const status = statusOf(invoice);
  const paid = paidOf(invoice);
  const left = leftOf(invoice);
  const draft = status === "draft";
  const open = isOpen(invoice);
  const maybe = maybeFor(invoice, account)[0];
  useBackButton(onBack, true, { web: false });

  const toTop = () => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  };
  useEffect(toTop, [view]);

  const send = async () => {
    if (isOffline()) {
      toast(t("You're offline. Connect to the internet and try again."));
      return;
    }
    const sent = asSent(invoice);
    const ready =
      made && made !== "failed" ? made : await invoiceFile(sent, owner).catch(() => null);
    if (!ready) {
      toast(t("The file couldn't be made. Try again."));
      return;
    }
    if ((await shareInvoice(sent, owner, ready.file)) && draft) {
      markSent(invoice.id);
      successFeedback();
      setView(null);
      toTop();
    }
  };

  const sendButton = (
    // A payment that may be for this invoice is the first thing to look at, before any reminder.
    <button
      onClick={() => void send()}
      className={draft || (open && !maybe) ? "btn-form" : "btn-quiet"}
    >
      <ShareIcon />{" "}
      {t(
        draft
          ? "Send to client"
          : status === "late"
            ? "Send a reminder"
            : open
              ? "Send again"
              : "Share the file",
      )}
    </button>
  );

  if (view === "edit")
    return (
      <InvoiceForm invoice={invoice} onBack={() => setView(null)} onSaved={() => setView(null)} />
    );

  if (view === "file")
    return (
      <FileView
        made={made}
        invoice={asSent(invoice)}
        onClose={() => setView(null)}
        button={sendButton}
      />
    );

  return (
    <div data-focus-flow className="flow">
      <BackTitle
        title={invoice.number ? t("Invoice {n}", { n: invoice.number }) : t("Draft invoice")}
        onBack={onBack}
        aside={<Status status={status} />}
      />
      {/* Read like the paper it is: who, what for, then the total. */}
      <section className="mt-4 rounded-2xl bg-card p-5 shadow-card">
        <p className="text-sm text-muted-foreground">
          {t(status === "paid" ? "Paid by" : open ? "Waiting for" : "For")}
        </p>
        <p className="mt-0.5 text-xl font-bold break-words">{t(invoice.client)}</p>
        <div aria-hidden="true" className="mt-4 h-0.5 rounded-full bg-accent" />
        <dl className="mt-2 text-base">
          <div className="flex items-baseline justify-between gap-6 py-2.5">
            <dt className="min-w-0 break-words">{t(invoice.work)}</dt>
            <dd className="shrink-0 font-semibold tabular-nums">{money(invoice.amount)}</dd>
          </div>
          {open && paid > 0 && (
            <div className="flex items-baseline justify-between gap-6 py-2.5">
              <dt className="text-muted-foreground">{t("Already paid")}</dt>
              <dd className="shrink-0 font-semibold text-success tabular-nums">
                {money(-paid, { sign: true })}
              </dd>
            </div>
          )}
          <div className="mt-1 flex flex-wrap items-end justify-between gap-x-6 border-t border-border pt-3 pb-2">
            <dt className="pb-1 text-muted-foreground">
              {t(
                open ? (paid > 0 ? "Left to pay" : "To pay") : status === "paid" ? "Paid" : "Total",
              )}
            </dt>
            <dd className={cn(status === "paid" && "text-success")}>
              <BigMoney value={open ? left : invoice.amount} className="text-3xl" />
            </dd>
          </div>
        </dl>
        {draft && (
          <p className="text-sm text-muted-foreground">{t("Not sent, so nobody owes it yet")}</p>
        )}
        <dl className="mt-3 divide-y divide-border border-t border-border text-base">
          <DetailRow label={t("Due")}>
            {draft && invoice.days
              ? t("{days} after you send it", { days: daysLabel(invoice.days) })
              : dayLabel(invoice.due)}
          </DetailRow>
          {invoice.cancelled ? (
            <DetailRow label={t("Cancelled on")}>{dayLabel(invoice.cancelled)}</DetailRow>
          ) : status === "paid" ? (
            <DetailRow
              label={t("Paid into")}
            >{`${t("Business account")} •••• ${owner.last4}`}</DetailRow>
          ) : (
            <DetailRow label={t("Your CliQ name")}>{owner.cliqName}</DetailRow>
          )}
        </dl>
      </section>

      {maybe && (
        <section className="mt-3 rounded-2xl bg-accent-soft p-5">
          <h2 className="text-base font-bold">
            {t("{name} sent {amount}", {
              name: t(maybe.merchant),
              amount: money(unmatched(maybe, account.invoices)),
            })}
          </h2>
          <p className="mt-1 text-sm">
            {dayLabel(maybe.day)} · {t("Is it for this invoice?")}
          </p>
          <button
            onClick={() => {
              const undo = match(maybe, invoice);
              successFeedback();
              toTop();
              toastUndo(t("Matched to invoice {n}", { n: invoice.number ?? "" }), undo);
            }}
            className="btn-form mt-4"
          >
            {t("Yes, match it")}
          </button>
        </section>
      )}

      {invoice.payments.map((payment) => {
        const day = account.transactions.find((x) => x.id === payment.txnId)?.day;
        return (
          <Link
            key={payment.txnId}
            to="/payments"
            search={{ id: payment.txnId }}
            className="press mt-3 flex items-center gap-3 rounded-2xl bg-success-soft px-5 py-4 text-base"
          >
            <span className="flex-1">
              <span className="block font-semibold">{t("Matched to a CliQ transfer")}</span>
              <span className="block text-sm tabular-nums">
                {money(payment.amount)}
                {day && ` · ${dayLabel(day)}`}
              </span>
            </span>
            <ChevronIcon className="size-4" />
          </Link>
        );
      })}

      {!draft && !invoice.cancelled && (
        <Progress
          className="mt-3 rounded-2xl bg-card px-5 py-4 shadow-card"
          steps={[
            { label: t("Created"), done: true },
            { label: t("Registered with JoFotara"), detail: t("Your tax invoice"), done: true },
            {
              label: t("Sent to the client"),
              detail: invoice.sentOn && dayLabel(invoice.sentOn),
              done: true,
            },
            {
              label: t("Paid with CliQ"),
              detail: open ? t("Changes to paid when the money arrives") : undefined,
              done: !open,
            },
          ]}
        />
      )}

      <div className="mt-5 flex gap-3">
        {draft && (
          <button onClick={() => setView("edit")} className="btn-quiet">
            {t("Edit")}
          </button>
        )}
        <button onClick={() => setView("file")} className="btn-quiet">
          <EyeIcon /> {t("See the file")}
        </button>
      </div>
      {draft && (
        <button
          onClick={() => {
            const undo = removeDraft(invoice);
            toastUndo(t("Draft deleted"), undo);
            onBack();
          }}
          className="btn-delete mt-1"
        >
          {t("Delete draft")}
        </button>
      )}
      {open && paid === 0 && (
        <button onClick={() => setCancelling(true)} className="btn-delete mt-1">
          {t("Cancel invoice")}
        </button>
      )}
      {open ? (
        <ClientDemo
          onPay={(amount, withNote) => {
            receiveCliq(invoice.client, amount, withNote ? String(invoice.number) : "");
            successFeedback();
            toTop();
            toast(t("{name} sent {amount}", { name: t(invoice.client), amount: money(amount) }));
          }}
          left={left}
        />
      ) : (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {t("Demo: CliQ and JoFotara aren't connected yet.")}
        </p>
      )}

      <BottomBar>
        {draft || open ? (
          sendButton
        ) : (
          <button onClick={onCopy} className="btn-quiet">
            {t("Copy to a new invoice")}
          </button>
        )}
      </BottomBar>

      <PopUp
        title={t("Cancel invoice {n}?", { n: invoice.number ?? "" })}
        open={cancelling}
        onClose={() => setCancelling(false)}
      >
        <p aria-hidden="true" className="px-1 text-xl font-bold">
          {t("Cancel invoice {n}?", { n: invoice.number ?? "" })}
        </p>
        <p className="mt-2 px-1 text-sm text-muted-foreground">
          {t(
            "{name} won't owe you {amount} anymore. The number can't be used again, and you can't undo this.",
            { name: t(invoice.client), amount: money(left) },
          )}
        </p>
        <button onClick={() => setCancelling(false)} className="btn-quiet mt-6">
          {t("Keep invoice")}
        </button>
        <button
          onClick={() => {
            cancelInvoice(invoice.id);
            setCancelling(false);
            toTop();
          }}
          className="btn-form mt-3 bg-destructive text-destructive-foreground"
        >
          {t("Cancel invoice")}
        </button>
      </PopUp>
    </div>
  );
}

/** Nobody can really pay in the demo, so this shows what the app does when they do. */
function ClientDemo({
  left,
  onPay,
}: {
  left: number;
  onPay: (amount: number, withNote: boolean) => void;
}) {
  const half = Math.ceil(left * 500) / 1000;
  const ways = [
    { label: "Pay all", run: () => onPay(left, true) },
    { label: "Pay half", run: () => onPay(half, true) },
    { label: "Pay without the note", run: () => onPay(left, false) },
  ];
  return (
    <section className="mt-3 rounded-2xl bg-card p-5 shadow-card">
      <h2 className="text-base font-bold">{t("Demo: act as the client")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("CliQ and JoFotara aren't connected yet. No real money moves.")}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {ways.map((way) => (
          <button
            key={way.label}
            onClick={way.run}
            className="press min-h-11 rounded-full bg-accent-soft px-4 text-sm font-bold text-accent"
          >
            {t(way.label)}
          </button>
        ))}
      </div>
    </section>
  );
}

/** The page of the file, exactly as the client gets it. */
function FileView({
  invoice,
  made,
  button,
  onClose,
}: {
  invoice: Invoice;
  made: ReturnType<typeof useInvoiceFile>;
  button: ReactNode;
  onClose: () => void;
}) {
  const owner = useOwner();
  useBackButton(onClose, true);

  return (
    <div data-focus-flow className="flow">
      <BackTitle title={t("What the client gets")} onBack={onClose} />
      <div className="mt-4 grid aspect-[420/595] w-full place-items-center overflow-hidden rounded-2xl bg-card shadow-card">
        {made === "failed" ? (
          <p role="alert" className="px-5 text-center text-sm text-muted-foreground">
            {t("The file couldn't be made. Try again.")}
          </p>
        ) : made ? (
          <img
            src={made.url}
            alt={[
              t("Invoice {n} from {name}", { n: invoice.number ?? "", name: businessOf(owner) }),
              `${t("For")}: ${t(invoice.client)}`,
              `${t("Work")}: ${t(invoice.work)}`,
              `${t("Amount")}: ${money(invoice.amount)}`,
              `${t("Due")}: ${dayLabel(invoice.due)}`,
            ].join(". ")}
            className="size-full"
          />
        ) : (
          <span role="status">
            <SpinnerIcon className="size-6 animate-spin text-accent motion-reduce:animate-none" />
            <span className="sr-only">{t("Loading")}</span>
          </span>
        )}
      </div>
      <BottomBar>{button}</BottomBar>
    </div>
  );
}

/** Who, for what, how much and when. It is kept as a draft, so nothing is lost or sent by mistake. */
function InvoiceForm({
  invoice,
  onBack,
  onSaved,
}: {
  invoice?: Invoice;
  onBack: () => void;
  onSaved: (draft: Invoice) => void;
}) {
  const [client, setClient] = useState(invoice?.client ?? "");
  const [picking, setPicking] = useState(!invoice);
  const [work, setWork] = useState(invoice ? t(invoice.work) : "");
  const [amount, setAmount] = useState(invoice ? String(invoice.amount) : "");
  const [days, setDays] = useState(String(invoice?.days ?? 14));
  const [tried, setTried] = useState(false);
  useBackButton(onBack, !picking, { web: !!invoice });

  if (picking)
    return (
      <ClientPicker
        // The first time there is no form to go back to.
        onBack={client ? () => setPicking(false) : onBack}
        web={!!client}
        onPick={(p) => {
          setClient(p.name);
          setPicking(false);
        }}
      />
    );

  const errors = {
    work: !work.trim() && t("Describe the work"),
    amount: !(Number(amount) > 0) && t("Enter an amount"),
  };

  return (
    <form
      data-focus-flow
      className="flow"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (errors.work || errors.amount) return;
        onSaved(
          saveDraft(
            {
              client,
              // Text that was not edited keeps its original, so it still follows the language.
              work: invoice && work.trim() === t(invoice.work) ? invoice.work : work.trim(),
              amount: Number(amount),
              days: Number(days),
            },
            invoice?.id,
          ),
        );
      }}
    >
      <BackTitle title={t(invoice ? "Edit draft" : "New invoice")} onBack={onBack} />
      <button
        type="button"
        onClick={() => setPicking(true)}
        className="press mt-4 flex w-full items-center gap-3 rounded-2xl bg-card px-5 py-3 text-start shadow-card"
      >
        <Initials name={client} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted-foreground">{t("For")}</span>
          <span className="block truncate text-sm font-semibold">{t(client)}</span>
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
            value={days}
            onChange={setDays}
          />
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("Counted from the day you send it")}
          </p>
        </div>
      </div>
      <BottomBar>
        <button type="submit" className="btn-form">
          {t(invoice ? "Save changes" : "Review invoice")}
        </button>
      </BottomBar>
    </form>
  );
}

/** The clients with the newest invoices come first. A new one only needs a name. */
function ClientPicker({
  onBack,
  onPick,
  web,
}: {
  onBack: () => void;
  onPick: (client: Person) => void;
  web: boolean;
}) {
  const { people, invoices } = useAccount();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  useBackButton(onBack, !adding, { web });

  if (adding)
    return (
      <PersonForm
        client
        suggestedName={query.trim()}
        onBack={() => setAdding(false)}
        onSaved={onPick}
      />
    );

  const place = (p: Person) => {
    const latest = invoices.findIndex((i) => i.client === p.name);
    return latest < 0 ? invoices.length : latest;
  };
  const about = (p: Person) => {
    const count = invoices.filter((i) => i.client === p.name).length;
    if (count === 0) return t("No invoices yet");
    return count === 1 ? t("1 invoice") : t("{n} invoices", { n: count });
  };
  const list = people
    .filter((p) => matches(query, [p.name]))
    .sort((a, b) => place(a) - place(b) || t(a.name).localeCompare(t(b.name)));

  return (
    <div data-focus-flow className="flow">
      <BackTitle title={t("Who is it for?")} onBack={onBack} />
      {people.length > 0 ? (
        <>
          <div className="mt-4">
            <SearchField
              value={query}
              onChange={setQuery}
              label={t("Search clients")}
              placeholder={t("Search name")}
            />
          </div>
          <ul className="mt-5 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
            {list.map((p) => (
              <li key={p.id}>
                <PersonRow person={p} detail={about(p)} onClick={() => onPick(p)} />
              </li>
            ))}
            {list.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                {t("No one matches that search.")}
              </li>
            )}
          </ul>
        </>
      ) : (
        <p className="my-auto text-center text-sm text-muted-foreground">
          {t("No clients yet. Add the first one.")}
        </p>
      )}
      <BottomBar>
        <button onClick={() => setAdding(true)} className="btn-form">
          <PlusIcon />{" "}
          <span className="truncate">
            {query.trim() && list.length === 0
              ? t("Add “{name}”", { name: query.trim() })
              : t("Add a new client")}
          </span>
        </button>
      </BottomBar>
    </div>
  );
}
