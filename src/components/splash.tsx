import { useEffect, useState } from "react";
import { LogoMark } from "@/components/icons";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SHOWN_MS = 1500;
const FADE_MS = 300;

/** Covers the app for a moment when it opens. The installed app's own launch screen looks the same. */
export function Splash() {
  const [stage, setStage] = useState<"shown" | "leaving" | "gone">("shown");

  useEffect(() => {
    const leave = setTimeout(() => setStage("leaving"), SHOWN_MS);
    const end = setTimeout(() => setStage("gone"), SHOWN_MS + FADE_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(end);
    };
  }, []);

  if (stage === "gone") return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 z-50 grid place-items-center bg-primary text-primary-foreground transition-opacity duration-300 ease-out",
        stage === "leaving" && "opacity-0",
      )}
    >
      <div className="text-center">
        <span className="animate-draw block">
          <LogoMark className="mx-auto size-20" />
        </span>
        <p className="animate-rise mt-4 text-4xl font-bold tracking-tight">{t("Wared")}</p>
      </div>
    </div>
  );
}
