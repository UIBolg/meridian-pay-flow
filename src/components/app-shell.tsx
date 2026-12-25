import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  AnalyticsIcon,
  CardIcon,
  HomeIcon,
  LogoMark,
  SettingsIcon,
  TransferIcon,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

const nav = [
  { label: "Home", icon: HomeIcon, to: "/" as const },
  { label: "Transfer", icon: TransferIcon, to: "/transfer" as const },
  { label: "Cards", icon: CardIcon, to: "/cards" as const },
  { label: "Analytics", icon: AnalyticsIcon, to: "/analytics" as const },
  { label: "Settings", icon: SettingsIcon, to: "/settings" as const },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <LogoMark />
      </div>
      <span className="text-base font-bold tracking-tight">Central Bank</span>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="framed:grid framed:min-h-dvh framed:place-items-center framed:bg-border">
      <div className="group/shell relative flex h-dvh w-full flex-col overflow-hidden bg-background framed:h-[min(864px,calc(100dvh-2rem))] framed:w-[410px] framed:rounded-[3rem] framed:border-10 framed:border-primary framed:shadow-lift">
        <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Logo />
          <Link
            to="/settings"
            aria-label="Open settings"
            className="press grid size-11 place-items-center"
          >
            <span className="grid size-9 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              AM
            </span>
          </Link>
        </header>

        <main id="app-scroll" className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-6">
          {children}
        </main>

        {/* Hidden while a screen marks itself as a focused flow, so its button stays in view. */}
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
              <span className="text-xs font-semibold">{item.label}</span>
            </Link>
          ))}
        </nav>

        <Toaster
          position="bottom-center"
          offset={{ bottom: 88 }}
          mobileOffset={{ bottom: 88 }}
          style={{ position: "absolute" }}
        />
      </div>
    </div>
  );
}
