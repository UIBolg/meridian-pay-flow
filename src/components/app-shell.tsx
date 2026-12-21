import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, CreditCard, Home, PieChart, Send, Settings, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
      <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-background framed:h-[min(864px,calc(100dvh-2rem))] framed:w-[410px] framed:rounded-[3rem] framed:border-10 framed:border-primary framed:shadow-lift">
        <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Logo />
          <div className="flex items-center gap-1.5">
            <button
              aria-label="Notifications"
              className="relative grid size-10 place-items-center rounded-xl text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
            >
              <Bell className="size-[18px]" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-destructive ring-2 ring-background" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors duration-150 hover:bg-secondary">
                <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  AM
                </span>
                <ChevronDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 rounded-xl">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold">Alex Moreau</p>
                  <p className="text-xs font-normal text-muted-foreground">alex@northwind.co</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Profile</DropdownMenuItem>
                <DropdownMenuItem>Account settings</DropdownMenuItem>
                <DropdownMenuItem>Support</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="app-scroll" className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-6">
          {children}
        </main>

        <nav className="z-30 flex shrink-0 items-stretch border-t border-border bg-card px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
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
