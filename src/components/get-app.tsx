import { useEffect, useState } from "react";
import { CloseIcon, LogoMark } from "@/components/icons";
import { isNative } from "@/lib/native";

const ANDROID_APP =
  "https://github.com/UIBolg/meridian-pay-flow/releases/latest/download/Wared.apk";

/** Shown only when a phone opens the link in a browser. Never inside the installed app. */
export function GetApp() {
  const [phone, setPhone] = useState<"iphone" | "android" | null>(null);

  useEffect(() => {
    if (isNative || matchMedia("(display-mode: standalone)").matches) return;
    if (/iPhone|iPad/.test(navigator.userAgent)) setPhone("iphone");
    else if (/Android/.test(navigator.userAgent)) setPhone("android");
  }, []);

  if (!phone) return null;

  return (
    <aside
      aria-label="Get the app"
      className="flex items-center gap-3 rounded-2xl bg-accent-soft py-3 pl-4 pr-1"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <LogoMark />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Get the Wared app</p>
        <p className="text-xs">
          {phone === "iphone"
            ? "Tap Share, then Add to Home Screen"
            : "Download it, then open the file to install"}
        </p>
      </div>
      {phone === "android" && (
        <a
          href={ANDROID_APP}
          className="press grid h-11 shrink-0 place-items-center rounded-full bg-accent px-4 text-sm font-bold text-accent-foreground"
        >
          Install
        </a>
      )}
      <button
        aria-label="Close"
        onClick={() => setPhone(null)}
        className="press grid size-11 shrink-0 place-items-center rounded-full"
      >
        <CloseIcon className="size-4" />
      </button>
    </aside>
  );
}
