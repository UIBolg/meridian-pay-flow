import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { Fragment, useEffect, type ReactNode } from "react";
import { AnalyticsIcon, CardIcon, HomeIcon, InvoiceIcon, TransferIcon } from "@/components/icons";
import { Welcome } from "@/components/welcome";
import { useAccount } from "@/lib/account";
import { t, useLang } from "@/lib/i18n";
import { leaveApp, listenForBack } from "@/lib/native";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

const nav = [
  { label: "Home", icon: HomeIcon, to: "/" as const },
  { label: "Transfer", icon: TransferIcon, to: "/transfer" as const },
  { label: "Invoices", icon: InvoiceIcon, to: "/invoices" as const },
  { label: "Cards", icon: CardIcon, to: "/cards" as const },
  { label: "Analytics", icon: AnalyticsIcon, to: "/analytics" as const },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  const lang = useLang();
  const { signedOut } = useAccount();

  useEffect(
    () =>
      listenForBack(() => {
        if (router.state.location.pathname === "/") leaveApp();
        else void router.navigate({ to: "/" });
      }),
    [router],
  );

  return (
    <div className="framed:grid framed:min-h-dvh framed:place-items-center framed:bg-border">
      <div className="group/shell relative flex h-dvh w-full flex-col overflow-hidden bg-background framed:h-[min(864px,calc(100dvh-2rem))] framed:w-[410px] framed:rounded-[3rem] framed:border-10 framed:border-primary framed:shadow-lift">
        {/* Phone frame on large screens: the camera cutout sits where a phone's would. */}
        <div aria-hidden="true" className="hidden h-11 shrink-0 place-items-center framed:grid">
          <span className="h-6 w-24 rounded-full bg-primary" />
        </div>

        <main
          id="app-scroll"
          className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-[calc(1rem+env(safe-area-inset-top))]"
        >
          {/* A new key redraws the screen in the new language. */}
          <Fragment key={lang}>{signedOut ? <Welcome /> : children}</Fragment>
        </main>

        {/* Hidden while signed out, or while a screen marks itself as a focused flow, so its button stays in view. */}
        {!signedOut && (
          <nav className="group-has-data-focus-flow/shell:hidden z-30 flex shrink-0 items-stretch border-t border-border bg-card px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
            {nav.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 press rounded-xl py-1.5",
                  pathname === item.to ? "bg-accent-soft text-accent" : "text-muted-foreground",
                )}
              >
                <item.icon className="size-5" />
                <span className="text-xs font-semibold">{t(item.label)}</span>
              </Link>
            ))}
          </nav>
        )}
        <Toaster
          position="bottom-center"
          duration={3000}
          offset={{ bottom: 88 }}
          mobileOffset={{ bottom: 88 }}
          dir={lang === "ar" ? "rtl" : "ltr"}
          style={{ position: "absolute" }}
        />
      </div>
    </div>
  );
}
