import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { AnalyticsIcon, CardIcon, HomeIcon, InvoiceIcon, TransferIcon } from "@/components/icons";
import { LockScreen } from "@/components/lock-screen";
import { Splash } from "@/components/splash";
import { Welcome } from "@/components/welcome";
import { t, useLang } from "@/lib/i18n";
import { goBackInScreen, leaveApp, listenForBack } from "@/lib/native";
import { lockWhenAway, useLocked, useUser } from "@/lib/user";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

const nav = [
  { label: "Home", icon: HomeIcon, to: "/" as const },
  { label: "Invoices", icon: InvoiceIcon, to: "/invoices" as const },
  { label: "Send", icon: TransferIcon, to: "/transfer" as const },
  { label: "Cards", icon: CardIcon, to: "/cards" as const },
  { label: "Analytics", icon: AnalyticsIcon, to: "/analytics" as const },
];

// The main action sits in the middle, in a raised circle.
const middle = 2;

// Toasts sit just above the floating bar and its raised circle.
const toastBottom = "calc(6.75rem + env(safe-area-inset-bottom))";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  const lang = useLang();
  const user = useUser();
  const signedOut = !user;
  const locked = useLocked();
  /** Nothing is drawn behind the lock when the app opens. Later, what was open stays as it was. */
  const [opened, setOpened] = useState(!locked);
  useEffect(() => {
    if (locked) return;
    setOpened(true);
    document.querySelector<HTMLElement>("#app-scroll h1")?.focus({ preventScroll: true });
  }, [locked]);
  useEffect(() => lockWhenAway(), []);
  const tab = nav.findIndex((item) => item.to === pathname);

  useEffect(
    () =>
      listenForBack(() => {
        if (router.state.location.pathname === "/") leaveApp();
        else void router.navigate({ to: "/" });
      }),
    [router],
  );

  // A swipe back in a browser goes one step back inside a transfer or a form, and loses nothing.
  useEffect(
    () =>
      router.history.block({
        enableBeforeUnload: false,
        blockerFn: ({ action }) => action === "BACK" && goBackInScreen(),
      }),
    [router],
  );

  return (
    <div className="framed:grid framed:min-h-dvh framed:place-items-center framed:bg-border">
      <div
        id="app-frame"
        className="group/shell @container relative flex h-dvh w-full flex-col overflow-hidden bg-background framed:h-[min(864px,calc(100dvh-2rem))] framed:w-[410px] framed:rounded-[3rem] framed:border-10 framed:border-primary framed:shadow-lift"
      >
        {/* Phone frame on large screens: the camera cutout sits where a phone's would. */}
        <div aria-hidden="true" className="hidden h-11 shrink-0 place-items-center framed:grid">
          <span className="h-6 w-24 rounded-full bg-primary" />
        </div>

        <main
          id="app-scroll"
          className="no-scrollbar min-h-0 flex-1 scroll-pb-32 overflow-y-auto overscroll-contain px-side pt-[calc(1rem+env(safe-area-inset-top))]"
        >
          {/* The space at the end is in here, not on the scrolling part, so a `BottomBar` reaches the edge. */}
          <div
            className={cn(
              "flex min-h-full flex-col",
              // Screens scroll under the floating bar, so they end above it.
              signedOut || locked
                ? "pb-6"
                : "pb-[calc(7.5rem+env(safe-area-inset-bottom))] group-has-data-focus-flow/shell:pb-6",
            )}
          >
            {/* A new key redraws the screen in the new language, or for another person. */}
            <Fragment key={`${lang}-${user?.id}`}>
              {signedOut ? (
                <Welcome />
              ) : (
                <>
                  {locked && <LockScreen />}
                  {(!locked || opened) && (
                    <div className={locked ? "hidden" : "contents"}>{children}</div>
                  )}
                </>
              )}
            </Fragment>
          </div>
        </main>

        {/* Hidden while signed out, or while a screen marks itself as a focused flow, so its button stays in view. */}
        {!signedOut && !locked && (
          <nav className="glass absolute inset-x-[calc(var(--spacing-side)-0.25rem)] bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)+0.25rem))] z-30 rounded-[1.75rem] p-1.5 group-has-data-focus-flow/shell:hidden">
            <div className="relative flex">
              {/* One pill slides between the tabs. It fades out on the middle one, and on screens that aren't a tab. */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-y-0 start-0 w-1/5 rounded-[1.375rem] bg-accent-soft/85 transition duration-300 ease-out",
                  (tab < 0 || tab === middle) && "opacity-0",
                )}
                style={{
                  transform: `translateX(${Math.max(0, tab) * (lang === "ar" ? -100 : 100)}%)`,
                }}
              />
              {nav.map((item, i) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className={cn(
                    "relative flex h-13 w-1/5 flex-col items-center justify-center gap-1 rounded-[1.375rem] transition duration-300 ease-out active:scale-95",
                    i === tab ? "text-accent" : "text-foreground",
                  )}
                >
                  {i === middle ? (
                    // Its label stays in line with the others; the circle rises above the bar.
                    <span className="relative h-5 w-full">
                      <span className="absolute bottom-0 start-1/2 -ms-7 grid size-14 place-items-center rounded-full border-4 border-card bg-accent text-accent-foreground">
                        <item.icon className="size-6" />
                      </span>
                    </span>
                  ) : (
                    <item.icon className="size-5" />
                  )}
                  <span className="max-w-full truncate text-xs font-semibold tracking-tight">
                    {t(item.label)}
                  </span>
                </Link>
              ))}
            </div>
          </nav>
        )}
        <Splash />
        <Toaster
          position="bottom-center"
          duration={3000}
          offset={{ bottom: toastBottom }}
          mobileOffset={{ bottom: toastBottom }}
          dir={lang === "ar" ? "rtl" : "ltr"}
          style={{ position: "absolute" }}
        />
      </div>
    </div>
  );
}
