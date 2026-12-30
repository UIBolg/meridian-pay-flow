import { Link } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BagIcon,
  BillIcon,
  CarIcon,
  CardIcon,
  CupIcon,
  InvoiceIcon,
  LaptopIcon,
  MoneyInIcon,
  MoneyOutIcon,
  PrinterIcon,
  RepeatIcon,
  SuitcaseIcon,
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  DeleteIcon,
  EyeIcon,
  EyeOffIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/icons";
import { tapFeedback, useBackButton } from "@/lib/native";
import { amountOnly, currency, dayLabel, isArabic, money, t, westernDigits } from "@/lib/i18n";
import { accountOf, isOnTheWay } from "@/lib/account";
import type { Person, Txn } from "@/lib/mock-data";
import { useLocked } from "@/lib/user";
import { cn } from "@/lib/utils";

/** The one dark surface on a screen. Only for the figure that matters most. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn("w-full min-w-0 rounded-2xl bg-primary p-5 text-primary-foreground", className)}
    >
      {children}
    </section>
  );
}

/** White surface with a title. */
export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-base font-bold">{title}</h2>
        {aside && <span className="shrink-0 text-sm text-muted-foreground">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/**
 * The name of a screen or a step. It takes the focus when it changes, so a screen reader starts
 * there, unless something is being typed.
 */
export function Title({ className, children }: { className?: string; children: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!(document.activeElement instanceof HTMLInputElement))
      title.current?.focus({ preventScroll: true });
  }, [children]);
  return (
    <h1 ref={title} tabIndex={-1} className={cn("font-bold outline-none", className)}>
      {children}
    </h1>
  );
}

export function PageTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <div>
      <Title className="text-2xl">{title}</Title>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

/** A plain list with a small title, for choices and pages. The figures on it are never the point. */
export function ListGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="px-1 text-sm font-semibold text-muted-foreground">{title}</h2>
      <div className="mt-2 divide-y divide-border rounded-2xl bg-card px-5 shadow-card">
        {children}
      </div>
    </section>
  );
}

/** What one row of a `ListGroup` looks like. Put it on a link or a button. */
export const listRow = "press flex min-h-14 w-full items-center gap-3 py-3 text-start text-base";

/** The inside of a row that opens something. */
export function RowText({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <>
      <span className="min-w-0 flex-1 font-semibold">{label}</span>
      {value !== undefined && (
        <span className="line-clamp-2 min-w-0 text-end text-sm break-words text-muted-foreground">
          {value}
        </span>
      )}
      <ChevronIcon className="size-4 shrink-0 text-muted-foreground" />
    </>
  );
}

/** Shown when there is really nothing yet: what will be here, and the one thing to do first. */
export function EmptyState({
  icon,
  title,
  detail,
  action,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col rounded-2xl bg-card p-5 text-center shadow-card">
      <div className="my-auto py-5">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent-soft text-accent">
          {icon}
        </span>
        <h2 className="mt-5 text-base font-bold">{title}</h2>
        <p className="mt-1 text-sm text-balance text-muted-foreground">{detail}</p>
      </div>
      <button onClick={onAction} className="btn-form">
        {action}
      </button>
    </section>
  );
}

/** The first letters of a name, in the language on screen. */
export function Initials({ name, className }: { name: string; className?: string }) {
  const words = t(name)
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/^ال(?=..)/, ""));
  const letters = (words.length > 1 ? words.slice(0, 2) : [...(words[0] ?? "")].slice(0, 2)).map(
    (part) => [...part][0]?.toUpperCase(),
  );
  // Arabic letters would join up without a space.
  const arabic = /[\u0600-\u06ff]/.test(letters.join(""));
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent",
        className,
      )}
    >
      {letters.join(arabic ? " " : "")}
    </span>
  );
}

/** One person in a list, with the full account unless there is something more useful to say. */
export function PersonRow({
  person,
  onClick,
  detail = accountOf(person),
  aside = <ChevronIcon className="size-4 text-muted-foreground" />,
}: {
  person: Person;
  onClick: () => void;
  detail?: string;
  aside?: ReactNode;
}) {
  return (
    <button onClick={onClick} className="press flex w-full items-center gap-3 py-3 text-start">
      <Initials name={person.name} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-base font-semibold break-words">{t(person.name)}</span>
        <span className="line-clamp-2 text-sm text-muted-foreground">{detail}</span>
      </span>
      {aside}
    </button>
  );
}

/** The first row of a list: adds one more of what the list shows. */
export function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className="press flex w-full items-center gap-3 py-3 text-start">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
          <PlusIcon />
        </span>
        <span className="min-w-0 flex-1 text-base font-semibold break-words text-accent">
          {label}
        </span>
      </button>
    </li>
  );
}

/** Adds one more of what the screen shows. Sits at the end of its title. */
export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="press flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-accent ps-3 pe-4 text-sm font-bold text-accent-foreground"
    >
      <PlusIcon /> {t("Add")}
      <span className="sr-only"> {label}</span>
    </button>
  );
}

/** The key figure on a screen, with a smaller currency. */
export function BigMoney({
  value,
  sign,
  className,
}: {
  value: number;
  sign?: boolean;
  className?: string;
}) {
  const mark = sign && (value < 0 ? "−" : "+");
  const [whole, fils] = amountOnly(value).split(".");
  const unit = <span className="text-[0.55em] font-semibold">{currency()}</span>;
  return (
    <p
      className={cn(
        "text-4xl font-bold tabular-nums tracking-tight max-[359px]:text-3xl",
        className,
      )}
    >
      <span className="sr-only">{money(value, { sign: !!sign })}</span>
      <span
        aria-hidden="true"
        className="inline-flex flex-wrap items-baseline gap-x-1.5 rtl:flex-row-reverse"
      >
        <span>
          {!isArabic() && mark}
          {unit}
        </span>
        <span dir="ltr">
          {isArabic() && mark}
          {whole}
          {/* Very large text can break here. */}
          <wbr />
          {fils && `.${fils}`}
        </span>
      </span>
    </p>
  );
}

/** What a payment is, like "Transport" or "Invoice 1040". */
export const txnType = (txn: Txn) =>
  txn.invoiceNumbers
    ? t("Invoice {n}", { n: txn.invoiceNumbers.join(isArabic() ? "، " : ", ") })
    : t(txn.category);

const spentOnIcon: Record<string, typeof CardIcon> = {
  Subscriptions: RepeatIcon,
  Bills: BillIcon,
  Supplies: BagIcon,
  Travel: SuitcaseIcon,
  Dining: CupIcon,
  Printing: PrinterIcon,
  Transport: CarIcon,
  Equipment: LaptopIcon,
};

/** Tells payments apart at a glance: money in, a transfer out, or what the card paid for. */
export function TxnIcon({
  txn,
  className,
}: {
  txn: Pick<Txn, "amount" | "category" | "cardId" | "invoiceNumbers">;
  className?: string;
}) {
  const incoming = txn.amount > 0;
  const Icon = incoming
    ? txn.invoiceNumbers
      ? InvoiceIcon
      : MoneyInIcon
    : txn.cardId
      ? (spentOnIcon[txn.category] ?? CardIcon)
      : MoneyOutIcon;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full",
        incoming ? "bg-success-soft text-success" : "bg-accent-soft text-accent",
        className,
      )}
    >
      <Icon />
    </span>
  );
}

export function TxnRow({ txn }: { txn: Txn }) {
  const incoming = txn.amount > 0;
  return (
    <li>
      <Link to="/payments" search={{ id: txn.id }} className="press flex items-center gap-3 py-3">
        <TxnIcon txn={txn} />
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
          {/* With large text, the amount moves under the name. */}
          <div className="min-w-0 flex-[1_1_5em]">
            <p className="line-clamp-2 text-base font-semibold break-words">{t(txn.merchant)}</p>
            <p className="line-clamp-2 text-sm break-words text-muted-foreground">
              {isOnTheWay(txn) && `${t("On the way")} · `}
              {txnType(txn)}
              {txn.note && !txn.invoiceNumbers?.includes(Number(txn.note)) && ` · ${txn.note}`}
            </p>
          </div>
          <div className="ms-auto text-end">
            <p
              className={cn(
                "text-base font-bold whitespace-nowrap tabular-nums max-[359px]:text-sm",
                incoming && "text-success",
              )}
            >
              {money(txn.amount, { sign: true })}
            </p>
            <p className="text-sm text-muted-foreground">{dayLabel(txn.day)}</p>
          </div>
        </div>
      </Link>
    </li>
  );
}

/** Switch with a 44px touch area around a smaller track. */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="group -my-2 grid size-11 shrink-0 place-items-center rounded-xl"
    >
      <span
        className={cn(
          "relative h-6 w-10 rounded-full transition-colors duration-150",
          checked ? "bg-accent" : "bg-control",
        )}
      >
        <span
          className={cn(
            "absolute start-0.5 top-0.5 size-5 rounded-full bg-card transition-transform duration-150 group-active:scale-90",
            checked && "translate-x-4 rtl:-translate-x-4",
          )}
        />
      </span>
    </button>
  );
}

/** The arrow in a circle. Only for "Send money" on Home. */
export function ButtonArrow() {
  return (
    <span className="grid size-10 place-items-center rounded-full bg-accent-strong transition-transform duration-150 group-active:translate-x-0.5 rtl:group-active:-translate-x-0.5 group-disabled:bg-transparent">
      <ArrowRightIcon />
    </span>
  );
}

export function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label={t("Back")}
      className="press grid size-11 shrink-0 place-items-center rounded-full bg-card shadow-card"
    >
      <ArrowLeftIcon />
    </button>
  );
}

/** White sheet along the bottom of a focused flow. It runs to the edges of the phone. */
export function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "-mx-side -mb-6 shrink-0 rounded-t-2xl bg-card px-side pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lift",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Holds the main button at the bottom of a step, form or detail screen. Longer content scrolls
 * behind it. The screen around it needs `flow`.
 */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <>
      {/* A message centered with `my-auto` right before this takes the free space instead. */}
      <div aria-hidden="true" className="min-h-5 flex-1 [.my-auto+&]:flex-none" />
      <Sheet className="sticky bottom-0 z-10">{children}</Sheet>
    </>
  );
}

/** A sheet that slides up over the screen, for a quick choice. A tap outside closes it. */
export function PopUp({
  title,
  open,
  onClose,
  overLock = false,
  children,
}: {
  /** The one sheet that can open while the app is locked. */
  overLock?: boolean;
  /** Read aloud when it opens. */
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const locked = useLocked();
  const shown = open && locked === overLock;
  useBackButton(onClose, shown);
  return (
    <Dialog.Root open={shown} onOpenChange={(next) => !next && onClose()}>
      {/* Stays inside the phone frame on large screens. */}
      <Dialog.Portal container={shown ? document.getElementById("app-frame") : null}>
        <Dialog.Overlay className="absolute inset-0 z-40 bg-primary/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="absolute inset-x-0 bottom-0 z-50 rounded-t-2xl bg-card px-side pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lift outline-none motion-safe:animate-slide-up"
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Title row for a screen that opens on top of another one. */
export function BackTitle({
  title,
  onBack,
  aside,
}: {
  title: string;
  onBack?: (() => void) | undefined;
  aside?: ReactNode;
}) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      {onBack && <BackButton onBack={onBack} />}
      <Title className="line-clamp-2 min-w-0 flex-1 text-xl break-words">{title}</Title>
      {aside}
    </div>
  );
}

/** Title and progress bar for a flow with a few steps. `step` starts at 0. */
export function StepTitle({
  title,
  step,
  all,
  onBack,
}: {
  title: string;
  step: number;
  all: number;
  onBack?: (() => void) | undefined;
}) {
  return (
    <header>
      <BackTitle
        title={title}
        onBack={onBack}
        aside={
          <span className="shrink-0 text-xs text-muted-foreground">
            {t("Step {n} of {all}", { n: step + 1, all })}
          </span>
        }
      />
      <div aria-hidden="true" className="mt-3 flex gap-1.5">
        {Array.from({ length: all }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              i <= step ? "bg-accent" : "bg-border",
            )}
          />
        ))}
      </div>
    </header>
  );
}

/** Steps that are done or still to do, one under the other. */
export function Progress({
  steps,
  className,
  showNext,
}: {
  /** Makes the first step that is not done stand out. */
  showNext?: boolean;
  className?: string;
  steps: { label: string; detail?: string | undefined; done: boolean }[];
}) {
  const next = showNext ? steps.findIndex((step) => !step.done) : -1;
  return (
    <ol className={className}>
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
              step.done
                ? "bg-success text-success-foreground"
                : cn("border-2", i === next ? "border-accent" : "border-control"),
            )}
          >
            {step.done && <CheckIcon className="size-4" />}
          </span>
          <span className="min-w-0 text-base leading-6">
            <span
              className={cn(
                "block font-semibold",
                !step.done && i !== next && "text-muted-foreground",
              )}
            >
              {step.label}
              <span className="sr-only">: {t(step.done ? "done" : "not yet")}</span>
            </span>
            {step.detail && (
              <span className="block text-sm text-muted-foreground">{step.detail}</span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-2.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-end font-semibold">{children}</dd>
    </div>
  );
}

export function Details({ children }: { children: ReactNode }) {
  return (
    <dl className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 text-sm shadow-card">
      {children}
    </dl>
  );
}

export function Field({
  label,
  error,
  hint,
  button,
  ...input
}: {
  label: string;
  error?: string | false | undefined;
  /** Shown under the field until there is an error. */
  hint?: string;
  /** Sits inside the end of the field. */
  button?: ReactNode;
} & ComponentProps<"input">) {
  const id = useId();
  const box = (
    <input
      id={id}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      className={cn("field", button && "pe-12", error && "ring-2 ring-destructive")}
      {...input}
    />
  );
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      {button ? (
        <div dir={input.dir} className="relative">
          {box}
          {button}
        </div>
      ) : (
        box
      )}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** A field that opens the phone's own list to choose from. */
export function SelectField({
  label,
  error,
  placeholder,
  options,
  ...select
}: {
  label: string;
  error?: string | false | undefined;
  placeholder: string;
  options: readonly { label: string; value: string }[];
} & ComponentProps<"select">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            "field appearance-none pe-12",
            !select.value && "text-muted-foreground",
            error && "ring-2 ring-destructive",
          )}
          {...select}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute end-5 top-1/2 -translate-y-1/2 text-muted-foreground">
          <ChevronIcon className="size-4 rotate-90" />
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** A field with a button that shows or hides what was typed. */
export function PasswordField(props: Omit<ComponentProps<typeof Field>, "type" | "button">) {
  const [shown, setShown] = useState(false);
  return (
    <Field
      {...props}
      type={shown ? "text" : "password"}
      dir="ltr"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      maxLength={64}
      button={
        <button
          type="button"
          aria-label={t(shown ? "Hide password" : "Show password")}
          onClick={() => setShown((v) => !v)}
          className="press absolute end-1.5 top-1.5 grid size-11 place-items-center rounded-full text-muted-foreground"
        >
          {shown ? <EyeIcon /> : <EyeOffIcon />}
        </button>
      }
    />
  );
}

const CODE_LENGTH = 6;

/** Six boxes over one real field, so the phone can fill in the code from a message. */
export function CodeField({
  value,
  onChange,
  error,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string | false | undefined;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {t("6-digit code")}
      </label>
      <div dir="ltr" className="group relative">
        <input
          id={id}
          autoFocus
          autoComplete="one-time-code"
          inputMode="numeric"
          disabled={disabled}
          maxLength={CODE_LENGTH}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          value={value}
          onChange={(e) => onChange(westernDigits(e.target.value).replace(/\D/g, ""))}
          // The boxes below show the digits, so the field itself is invisible.
          className="absolute inset-0 z-10 w-full rounded-xl bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
        />
        <div aria-hidden="true" className="flex gap-2">
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <span
              key={i}
              className={cn(
                "grid h-14 min-w-0 flex-1 place-items-center rounded-xl text-2xl font-semibold transition-shadow duration-150",
                disabled ? "bg-border text-muted-foreground" : "bg-card shadow-card",
                error
                  ? "ring-2 ring-destructive"
                  : i === Math.min(value.length, CODE_LENGTH - 1) &&
                      "ring-accent group-focus-within:ring-2",
              )}
            >
              {value[i]}
            </span>
          ))}
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="field ps-12 pe-12"
      />
      {value && (
        <button
          aria-label={t("Clear search")}
          onClick={() => onChange("")}
          className="press absolute end-1.5 top-1.5 grid size-11 place-items-center rounded-full text-muted-foreground"
        >
          <CloseIcon className="size-4" />
        </button>
      )}
    </div>
  );
}

/** Row of options where one is picked. */
export function Choices<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex rounded-xl bg-border p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "press min-h-11 min-w-0 flex-1 rounded-lg px-1 text-sm break-words font-semibold",
            value === o.value ? "bg-card" : "text-muted-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Number keys for a `Sheet`. The PIN and the amount screens share them. */
export function Keypad({ onKey, dot = true }: { onKey: (key: string) => void; dot?: boolean }) {
  return (
    <div dir="ltr" className="grid auto-rows-[clamp(2.75rem,5.5dvh,3rem)] grid-cols-3">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"].map((k) =>
        k === "." && !dot ? (
          <span key={k} />
        ) : (
          <button
            key={k}
            type="button"
            onClick={() => {
              tapFeedback();
              onKey(k);
            }}
            aria-label={k === "back" ? t("Delete last digit") : t("Enter {n}", { n: k })}
            className="press flex items-center justify-center rounded-2xl text-2xl font-semibold active:bg-accent-soft"
          >
            {k === "back" ? <DeleteIcon className="size-6" /> : k}
          </button>
        ),
      )}
    </div>
  );
}
