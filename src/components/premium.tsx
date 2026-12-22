import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Dark signature surface shared by the lead section of every screen. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn(
        "gradient-hero relative isolate w-full min-w-0 overflow-hidden rounded-2xl p-6 text-primary-foreground shadow-lift",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-white/5" />
      {children}
    </section>
  );
}

/** Arrow medallion on the right of a `btn-main` button. */
export function ButtonArrow() {
  return (
    <span className="grid size-10 place-items-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-0.5">
      <ArrowUpRight className="size-[18px]" />
    </span>
  );
}
