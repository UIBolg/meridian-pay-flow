import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { LockIcon, LogoMark, SignOutIcon } from "@/components/icons";
import { toast } from "sonner";
import { BackTitle, Choices, Initials, Panel, Section, Toggle } from "@/components/kit";
import { OwnerCheck } from "@/components/owner-check";
import { PinCheck, PinCreate } from "@/components/pin-check";
import { resetAccount, setSetting, useAccount, useOwner } from "@/lib/account";
import { setLang, t, useLang } from "@/lib/i18n";
import { sampleUser } from "@/lib/mock-data";
import { openSession } from "@/lib/user";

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

type ToggleRow = { key: "email" | "push" | "weekly"; label: string; description: string };

const languages = [
  { label: "English", value: "en" },
  { label: "العربية", value: "ar" },
] as const;

const notificationRows: ToggleRow[] = [
  { key: "email", label: "Email alerts", description: "Receipts, statements and account updates" },
  {
    key: "push",
    label: "Phone notifications",
    description: "Transfers, frozen cards and large payments",
  },
  { key: "weekly", label: "Weekly summary", description: "Your spending and income, every Monday" },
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
  const { settings, pin } = useAccount();
  const owner = useOwner();
  const [view, setView] = useState<"two-factor" | "old-pin" | "new-pin" | null>(null);
  const router = useRouter();
  const lang = useLang();
  const [confirming, setConfirming] = useState(false);
  const close = () => setView(null);
  const turnOffTwoStep = () => {
    setSetting("twoFactor", false);
    toast(t("Two-step login is off"));
  };

  if (view === "two-factor")
    return (
      <PinCheck
        detail={t("To turn off two-step login")}
        onBack={close}
        onPass={() => {
          close();
          turnOffTwoStep();
        }}
      />
    );
  if (view === "old-pin")
    return (
      <PinCheck
        detail={t("Type your current PIN first")}
        onBack={close}
        onPass={() => setView("new-pin")}
      />
    );
  if (view === "new-pin")
    return (
      <PinCreate
        onBack={close}
        onDone={() => {
          close();
          toast(t("Your new PIN is ready"));
        }}
      />
    );

  return (
    <div className="space-y-5">
      <BackTitle title={t("Settings")} onBack={() => void router.navigate({ to: "/" })} />

      <Panel className="flex items-center gap-4">
        <Initials
          name={owner.name}
          className="size-14 bg-primary-soft text-base text-primary-foreground"
        />
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold">{t(owner.name)}</p>
          <p className="truncate text-sm text-primary-muted">{owner.email}</p>
        </div>
      </Panel>

      <Section title={t("Language")}>
        <div className="mt-3">
          <Choices options={languages} value={lang} onChange={setLang} />
        </div>
      </Section>

      <Section title={t("Security")}>
        <div className="mt-1 divide-y divide-border">
          <SwitchRow
            checked={settings.twoFactor}
            onChange={() => {
              if (settings.twoFactor) return setConfirming(true);
              setSetting("twoFactor", true);
              toast(t("Two-step login is on"));
            }}
            label={t("Two-step login")}
            description={t("You'll type a code from your phone when you log in")}
          />
          <div className="flex items-center justify-between gap-4 pt-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <LockIcon className="size-4" /> {t("PIN")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("For when Face ID or fingerprint doesn't work")}
              </p>
            </div>
            <button
              onClick={() => setView(pin ? "old-pin" : "new-pin")}
              className="press h-11 shrink-0 rounded-full border border-border px-5 text-sm font-semibold"
            >
              {t(pin ? "Change PIN" : "Create PIN")}
            </button>
          </div>
        </div>
      </Section>

      <Section title={t("Notifications")}>
        <div className="mt-1 divide-y divide-border">
          {notificationRows.map((row) => (
            <SwitchRow
              key={row.key}
              checked={settings[row.key]}
              onChange={() => setSetting(row.key, !settings[row.key])}
              label={t(row.label)}
              description={t(row.description)}
            />
          ))}
        </div>
      </Section>

      <div className="space-y-3">
        <Link to="/account" className="btn-quiet">
          {t("Account details")}
        </Link>
        <Link to="/people" className="btn-quiet">
          {t("Manage contacts")}
        </Link>
        {owner.id === sampleUser.id && (
          <button
            onClick={() => {
              const undo = resetAccount();
              toast(t("The sample data is back"), { action: { label: t("Undo"), onClick: undo } });
            }}
            className="btn-quiet"
          >
            {t("Reset the demo")}
          </button>
        )}
        <Link to="/preview" className="btn-quiet">
          {t("Preview")}
        </Link>
        <button
          onClick={() => {
            void router.navigate({ to: "/" });
            openSession(null);
          }}
          className="btn-quiet text-destructive"
        >
          <SignOutIcon className="size-4" /> {t("Log out")}
        </button>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <LogoMark className="size-4" /> {t("Wared")} 1.0
      </p>
      <OwnerCheck
        open={confirming}
        detail={t("To turn off two-step login")}
        onClose={() => setConfirming(false)}
        onPass={() => {
          setConfirming(false);
          turnOffTwoStep();
        }}
        onUsePin={() => {
          setConfirming(false);
          setView("two-factor");
        }}
      />
    </div>
  );
}
