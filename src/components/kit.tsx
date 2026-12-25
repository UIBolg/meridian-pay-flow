import { Link } from "@tanstack/react-router";
import { useId, type ComponentProps, type ReactNode } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  DeleteIcon,
  SearchIcon,
} from "@/components/icons";
import { tapFeedback } from "@/lib/native";
import { amountOnly, currency, dayLabel, isArabic, money, t } from "@/lib/i18n";
import type { Txn } from "@/lib/mock-data";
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
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {aside && <span className="shrink-0 text-xs text-muted-foreground">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export function PageTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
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
  const unit = <span className="text-[0.55em] font-semibold">{currency()}</span>;
  return (
    <p
      className={cn(
        "whitespace-nowrap text-4xl font-bold tabular-nums tracking-tight max-[359px]:text-3xl",
        className,
      )}
    >
      <span className="sr-only">{money(value, { sign: !!sign })}</span>
      <span aria-hidden="true" className="inline-flex items-baseline gap-1.5 rtl:flex-row-reverse">
        <span>
          {!isArabic() && mark}
          {unit}
        </span>
        <span dir="ltr">
          {isArabic() && mark}
          {amountOnly(value)}
        </span>
      </span>
    </p>
  );
}

/** What a payment is, like "Transport" or "Invoice 1040". */
export const txnType = (txn: Txn) =>
  txn.invoiceNumber ? t("Invoice {n}", { n: txn.invoiceNumber }) : t(txn.category);

export function TxnRow({ txn }: { txn: Txn }) {
  const incoming = txn.amount > 0;
  return (
    <li>
      <Link to="/payments" search={{ id: txn.id }} className="press flex items-center gap-3 py-3">
        <Initials name={txn.merchant} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{t(txn.merchant)}</p>
          <p className="truncate text-xs text-muted-foreground">
            {txnType(txn)}
            {txn.note && ` · ${txn.note}`}
          </p>
        </div>
        <div className="text-end">
          <p
            className={cn(
              "text-sm font-bold tabular-nums",
              incoming ? "text-success" : "text-destructive",
            )}
          >
            {money(txn.amount, { sign: true })}
          </p>
          <p className="text-xs text-muted-foreground">{dayLabel(txn.day)}</p>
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

/** Arrow on the right of a `btn-main` button. */
export function ButtonArrow() {
  return (
    <span className="grid size-10 place-items-center rounded-full bg-accent-strong transition-transform duration-150 group-active:translate-x-0.5 rtl:group-active:-translate-x-0.5 group-disabled:bg-transparent">
      <ArrowRightIcon />
    </span>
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
    <div className="flex h-11 items-center gap-3">
      {onBack && (
        <button
          onClick={onBack}
          aria-label={t("Back")}
          className="press grid size-11 shrink-0 place-items-center rounded-full bg-card shadow-card"
        >
          <ArrowLeftIcon />
        </button>
      )}
      <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{title}</h1>
      {aside}
    </div>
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
  ...input
}: { label: string; error?: string | false | undefined } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn("field", error && "ring-2 ring-destructive")}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-semibold text-destructive">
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
          className="press absolute end-0.5 top-0.5 grid size-11 place-items-center rounded-full text-muted-foreground"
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
            "press h-11 flex-1 rounded-lg text-sm font-semibold",
            value === o.value ? "bg-card" : "text-muted-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Number keys. The PIN and the amount screens share them. */
export function Keypad({
  onKey,
  dot = true,
  className,
}: {
  onKey: (key: string) => void;
  dot?: boolean;
  className?: string;
}) {
  return (
    <div dir="ltr" className={cn("grid auto-rows-[3.5rem] grid-cols-3 gap-x-2 gap-y-1", className)}>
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
            className={cn(
              "press flex items-center justify-center rounded-2xl text-2xl font-semibold active:bg-accent-soft",
              /\d/.test(k) && "bg-card shadow-card",
            )}
          >
            {k === "back" ? <DeleteIcon className="size-6" /> : k}
          </button>
        ),
      )}
    </div>
  );
}
