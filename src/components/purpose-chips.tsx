import { purposes, type Purpose } from "@/lib/mock-data";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** What the money is for. Tapping the picked one again clears it. */
export function PurposeChips({
  value,
  onChange,
  inCard = false,
}: {
  value: Purpose | null;
  onChange: (value: Purpose | null) => void;
  /** Gray instead of white, so they show on a white card. */
  inCard?: boolean;
}) {
  const idle = inCard ? "bg-background" : "bg-card shadow-card";
  return (
    <div className="flex flex-wrap gap-2">
      {purposes.map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={value === p}
          onClick={() => onChange(value === p ? null : p)}
          className={cn(
            "press h-11 rounded-full px-4 text-sm font-bold",
            value === p ? "bg-accent text-accent-foreground" : idle,
          )}
        >
          {t(p)}
        </button>
      ))}
    </div>
  );
}
