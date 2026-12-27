import { purposes, type Purpose } from "@/lib/mock-data";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** What the money is for. In one row it runs off the edge, so it is clear that there is more. */
export function PurposeChips({
  value,
  onChange,
  oneRow = false,
}: {
  value: Purpose | null;
  onChange: (value: Purpose | null) => void;
  oneRow?: boolean;
}) {
  return (
    <div
      className={cn("flex gap-2", oneRow ? "no-scrollbar -mx-4 overflow-x-auto px-4" : "flex-wrap")}
    >
      {purposes.map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={value === p}
          onClick={(e) => {
            onChange(value === p ? null : p);
            if (oneRow) e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" });
          }}
          className={cn(
            "press h-11 shrink-0 rounded-full px-4 text-sm font-bold",
            value === p ? "bg-accent text-accent-foreground" : "bg-card shadow-card",
          )}
        >
          {t(p)}
        </button>
      ))}
    </div>
  );
}
