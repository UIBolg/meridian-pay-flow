import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The front of a bank card. */
export function CardFace({
  label,
  network,
  last4,
  holder,
  expiry,
  frozen = false,
}: {
  label: string;
  network: string;
  last4: string;
  holder: string;
  expiry: string;
  frozen?: boolean;
}) {
  return (
    <span
      className={cn(
        "block w-full rounded-2xl p-5 text-start text-primary-foreground",
        frozen ? "bg-frozen" : "bg-primary",
      )}
    >
      <span className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-semibold">{t(label)}</span>
        <span className="font-bold">{network}</span>
      </span>
      <span className="mt-7 block text-base font-semibold tabular-nums tracking-widest">
        <span dir="ltr">•••• •••• •••• {last4}</span>
      </span>
      <span className="mt-5 flex items-end justify-between gap-3 text-xs">
        <span className="min-w-0 truncate">{t(holder)}</span>
        <span className="tabular-nums">{expiry}</span>
      </span>
    </span>
  );
}
