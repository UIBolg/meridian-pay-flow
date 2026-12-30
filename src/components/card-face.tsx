import { money, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The front of a bank card. */
export function CardFace({
  label,
  network,
  last4,
  holder,
  expiry,
  frozen = false,
  number,
  usage,
}: {
  label: string;
  network: string;
  last4: string;
  holder?: string;
  expiry: string;
  frozen?: boolean;
  /** All the digits, once the owner is checked. */
  number?: string | undefined;
  /** In the list of cards, how much of the limit is used stands in place of the holder. */
  usage?: { spent: number; limit: number; percent: number };
}) {
  return (
    <span
      className={cn(
        "block w-full rounded-2xl p-5 text-start text-primary-foreground",
        frozen ? "bg-frozen" : "bg-primary",
      )}
    >
      <span className="flex items-center justify-between gap-3 text-sm">
        <span className="line-clamp-2 min-w-0 text-base font-semibold break-words">{t(label)}</span>
        <span className="flex shrink-0 items-center gap-3">
          {frozen && (
            <span className="rounded-full bg-primary-foreground px-2.5 py-1 text-xs font-bold text-foreground">
              {t("Frozen")}
            </span>
          )}
          <span className="font-bold">{network}</span>
        </span>
      </span>
      <span className="mt-6 block text-base font-semibold tabular-nums tracking-widest max-[359px]:tracking-normal">
        <span dir="ltr">{number ?? `•••• •••• •••• ${last4}`}</span>
      </span>
      {usage ? (
        <span className="mt-5 block text-sm tabular-nums">
          <span className="flex flex-wrap justify-between gap-x-3">
            <span className="font-semibold">
              {t("{amount} spent", { amount: money(usage.spent) })}
            </span>
            <span>{t("of {amount}", { amount: money(usage.limit) })}</span>
          </span>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-primary-foreground/25">
            <span
              className="block h-full rounded-full bg-primary-foreground"
              style={{ width: `${usage.percent}%` }}
            />
          </span>
        </span>
      ) : (
        <span className="mt-5 flex items-end justify-between gap-3 text-sm">
          <span className="min-w-0 truncate">{t(holder ?? "")}</span>
          <span className="tabular-nums">{expiry}</span>
        </span>
      )}
    </span>
  );
}
