import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { money, type Txn } from "@/lib/mock-data";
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

export function Initials({ children, className }: { children: string; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function TxnRow({ txn }: { txn: Txn }) {
  const incoming = txn.amount > 0;
  return (
    <li className="flex items-center gap-3 py-3">
      <Initials>{txn.initials}</Initials>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{txn.merchant}</p>
        <p className="truncate text-xs text-muted-foreground">{txn.category}</p>
      </div>
      <div className="text-right">
        <p
          className={cn(
            "text-sm font-bold tabular-nums",
            incoming ? "text-success" : "text-destructive",
          )}
        >
          {incoming ? "+" : "−"}
          {money(Math.abs(txn.amount))}
        </p>
        <p className="text-xs text-muted-foreground">{txn.when}</p>
      </div>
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
            "absolute left-0.5 top-0.5 size-5 rounded-full bg-card transition-transform duration-150 group-active:scale-90",
            checked && "translate-x-4",
          )}
        />
      </span>
    </button>
  );
}

/** Arrow on the right of a `btn-main` button. */
export function ButtonArrow() {
  return (
    <span className="grid size-10 place-items-center rounded-full bg-accent-strong transition-transform duration-150 group-active:translate-x-0.5 group-disabled:bg-transparent">
      <ArrowRightIcon />
    </span>
  );
}
