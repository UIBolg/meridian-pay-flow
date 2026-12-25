import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { LockIcon, LogoMark, SignOutIcon } from "@/components/icons";
import { toast } from "sonner";
import { BackTitle, Panel, Section, Toggle } from "@/components/kit";
import { PinCheck } from "@/components/pin-check";
import { resetAccount } from "@/lib/account";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Wared" },
      {
        name: "description",
        content: "Manage your security and notification preferences.",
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
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function SettingsPage() {
  const [notifications, setNotifications] = useState({ email: true, push: true, weekly: false });
  const [twoFactor, setTwoFactor] = useState(true);
  const [checking, setChecking] = useState(false);
  const router = useRouter();

  const toggleNotification = (key: keyof typeof notifications) =>
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));

  if (checking)
    return (
      <PinCheck
        detail="To turn off two-factor authentication"
        onBack={() => setChecking(false)}
        onPass={() => {
          setChecking(false);
          setTwoFactor(false);
          toast("Two-factor authentication is off");
        }}
      />
    );

  return (
    <div className="space-y-5">
      <BackTitle title="Settings" onBack={() => void router.navigate({ to: "/" })} />

      <Panel className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary-soft text-base font-bold">
          AM
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold">Alex Moreau</p>
          <p className="truncate text-sm text-primary-muted">alex@northwind.co</p>
        </div>
      </Panel>

      <Section title="Security">
        <div className="mt-1 divide-y divide-border">
          <SwitchRow
            checked={twoFactor}
            onChange={() => {
              if (twoFactor) return setChecking(true);
              setTwoFactor(true);
              toast("Two-factor authentication is on");
            }}
            label="Two-factor authentication"
            description="Ask for a code from your phone at sign in"
          />
          <div className="flex items-center justify-between gap-4 pt-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <LockIcon className="size-4" /> Password
              </p>
              <p className="text-xs text-muted-foreground">Last changed 3 months ago</p>
            </div>
            <button
              onClick={() => toast("Password changes aren't wired up in this prototype")}
              className="press h-11 rounded-full border border-border px-5 text-sm font-semibold"
            >
              Change
            </button>
          </div>
        </div>
      </Section>

      <Section title="Notifications">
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
      </Section>

      <div className="space-y-3">
        <Link to="/people" className="btn-quiet">
          Manage people
        </Link>
        <button
          onClick={() => {
            resetAccount();
            toast("The sample data is back");
          }}
          className="btn-quiet"
        >
          Reset the demo
        </button>
      </div>

      <button
        onClick={() => toast("Sign out isn't wired up in this prototype")}
        className="btn-quiet text-destructive"
      >
        <SignOutIcon className="size-4" /> Sign out
      </button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <LogoMark className="size-4" /> Wared 1.0
      </p>
    </div>
  );
}
