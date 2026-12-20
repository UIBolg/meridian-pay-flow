import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Central Bank" },
      {
        name: "description",
        content: "Manage your profile, security, and notification preferences.",
      },
    ],
  }),
  component: SettingsPage,
});

type ToggleRow = { key: string; label: string; description: string };

const notificationRows: ToggleRow[] = [
  { key: "email", label: "Email alerts", description: "Receipts, statements, and account updates" },
  {
    key: "push",
    label: "Push notifications",
    description: "Transfers, freezes, and large transactions",
  },
  { key: "weekly", label: "Weekly summary", description: "A Monday digest of spending and income" },
];

function SwitchRow({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors duration-150",
          checked ? "bg-accent" : "bg-input",
        )}
      >
        <span
          className={cn(
            "absolute left-0.5 top-0.5 size-4 rounded-full bg-background shadow transition-transform duration-150",
            checked && "translate-x-4",
          )}
        />
      </button>
    </div>
  );
}

function SettingsPage() {
  const [notifications, setNotifications] = useState({ email: true, push: true, weekly: false });
  const [twoFactor, setTwoFactor] = useState(true);
  const [currency, setCurrency] = useState("USD");

  const toggleNotification = (key: keyof typeof notifications) =>
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="animate-fade-up mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your profile, security, and preferences
        </p>
      </div>

      <section className="rounded-2xl bg-card p-6 shadow-card">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
            AM
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold">Alex Moreau</p>
            <p className="text-sm text-muted-foreground">alex@northwind.co</p>
          </div>
          <button
            onClick={() => toast("Profile editing isn't wired up in this prototype")}
            className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold transition-colors duration-150 hover:bg-secondary"
          >
            Edit
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-card p-6 shadow-card">
        <h2 className="text-sm font-bold">Security</h2>
        <div className="mt-1 divide-y divide-border">
          <SwitchRow
            checked={twoFactor}
            onChange={() => {
              setTwoFactor((v) => !v);
              toast(
                twoFactor
                  ? "Two-factor authentication disabled"
                  : "Two-factor authentication enabled",
              );
            }}
            label="Two-factor authentication"
            description="Require a code from your phone when signing in"
          />
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <ShieldCheck className="size-4 text-success" /> Password
              </p>
              <p className="text-xs text-muted-foreground">Last changed 3 months ago</p>
            </div>
            <button
              onClick={() => toast("Password changes aren't wired up in this prototype")}
              className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold transition-colors duration-150 hover:bg-secondary"
            >
              Change
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-card p-6 shadow-card">
        <h2 className="text-sm font-bold">Notifications</h2>
        <div className="mt-1 divide-y divide-border">
          {notificationRows.map((row) => (
            <SwitchRow
              key={row.key}
              checked={notifications[row.key as keyof typeof notifications]}
              onChange={() => toggleNotification(row.key as keyof typeof notifications)}
              label={row.label}
              description={row.description}
            />
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-card p-6 shadow-card">
        <h2 className="text-sm font-bold">Preferences</h2>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Currency</p>
            <p className="text-xs text-muted-foreground">Used across balances and transactions</p>
          </div>
          <div className="flex gap-1 rounded-xl bg-secondary p-1">
            {["USD", "EUR", "GBP"].map((c) => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-150",
                  currency === c
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      <button
        onClick={() => toast("Sign out isn't wired up in this prototype")}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-bold text-destructive shadow-card transition-colors duration-150 hover:bg-secondary"
      >
        <LogOut className="size-4" /> Sign out
      </button>
    </div>
  );
}
