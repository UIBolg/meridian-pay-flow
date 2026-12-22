import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, CreditCard, Home, PieChart, Send, Settings, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

const nav = [
  { label: "Home", icon: Home, to: "/" as const },
  { label: "Transfer", icon: Send, to: "/transfer" as const },
  { label: "Cards", icon: CreditCard, to: "/cards" as const },
  { label: "Analytics", icon: PieChart, to: "/analytics" as const },
  { label: "Settings", icon: Settings, to: "/settings" as const },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M12 3.2 20 8H4l8-4.8ZM4 10h16M5.5 10v7.5M10 10v7.5M14 10v7.5M18.5 10v7.5M3 20.5h18"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span className="text-[17px] font-extrabold tracking-tight">Central Bank</span>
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
            className="grid size-9 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
          >
            AM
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
                "flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 transition-colors duration-150",
                pathname === item.to ? "bg-accent-soft text-accent" : "text-muted-foreground",
              )}
            >
              <item.icon className="size-5" />
              <span className="text-[11px] font-semibold">{item.label}</span>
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
