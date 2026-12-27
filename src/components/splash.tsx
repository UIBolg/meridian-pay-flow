import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LogoMark } from "@/components/icons";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SHOWN_MS = 1700;
const LEAVE_MS = 500;

/** How the cover ends up as the logo tile of the login screen, when that screen is under it. */
function shrink(cover: HTMLElement, logo: HTMLElement) {
  const target = document.querySelector("[data-splash-target]");
  if (!target) return null;
  const all = cover.getBoundingClientRect();
  const from = logo.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const mark = target.querySelector("svg")!.getBoundingClientRect();
  const sides = [
    to.top - all.top,
    all.right - to.right,
    all.bottom - to.bottom,
    to.left - all.left,
  ];
  const x = mark.x + mark.width / 2 - from.x - from.width / 2;
  const y = mark.y + mark.height / 2 - from.y - from.height / 2;
  return {
    cover: {
      clipPath: `inset(${sides.map((side) => `${side}px`).join(" ")} round ${getComputedStyle(target).borderRadius})`,
    },
    logo: { transform: `translate(${x}px, ${y}px) scale(${mark.width / from.width})` },
  };
}

/** The first thing in the app. The installed app's own launch screen looks the same. */
export function Splash() {
  const [stage, setStage] = useState<"shown" | "leaving" | "gone">("shown");
  const [end, setEnd] = useState<{ cover: CSSProperties; logo: CSSProperties } | null>(null);
  const cover = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const leave = setTimeout(() => {
      if (cover.current && logo.current) setEnd(shrink(cover.current, logo.current));
      setStage("leaving");
    }, SHOWN_MS);
    const gone = setTimeout(() => setStage("gone"), SHOWN_MS + LEAVE_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(gone);
    };
  }, []);

  if (stage === "gone") return null;
  const leaving = stage === "leaving";

  return (
    <div
      ref={cover}
      aria-hidden="true"
      style={{ clipPath: "inset(0px 0px 0px 0px round 0px)", ...end?.cover }}
      className={cn(
        "absolute inset-0 z-50 grid place-items-center overflow-hidden bg-primary text-primary-foreground transition-[clip-path,opacity] duration-500 ease-in-out",
        leaving && "pointer-events-none",
        leaving && !end && "opacity-0",
      )}
    >
      <div className="text-center">
        <span
          ref={logo}
          style={end?.logo}
          className="relative mx-auto grid size-24 transition-transform duration-500 ease-in-out"
        >
          <span className="animate-ripple col-start-1 row-start-1 rounded-full border-2 border-accent" />
          <span className="animate-draw col-start-1 row-start-1">
            <LogoMark className="size-24" />
          </span>
        </span>
        <div className={cn("transition-opacity duration-150", leaving && "opacity-0")}>
          <p className="animate-rise mt-5 text-4xl font-bold tracking-tight">{t("Wared")}</p>
          <p className="animate-rise mx-auto mt-2 max-w-64 text-sm text-balance text-primary-muted [animation-delay:0.7s]">
            {t("Send invoices, get paid and see where your money goes.")}
          </p>
        </div>
      </div>
    </div>
  );
}
