import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { LogoMark, SignOutIcon } from "@/components/icons";
import {
  BackTitle,
  BottomBar,
  Choices,
  Field,
  Initials,
  ListGroup,
  listRow,
  RowText,
  Toggle,
} from "@/components/kit";
import { OwnerCheck } from "@/components/owner-check";
import { PinCheck, PinCreate } from "@/components/pin-check";
import { setBusiness, setSetting, useAccount, useOwner } from "@/lib/account";
import { setLang, t, useLang } from "@/lib/i18n";
import { useBackButton } from "@/lib/native";
import { businessOf, openSession } from "@/lib/user";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Wared" },
      { name: "description", content: "Your business, security, language and help." },
    ],
  }),
  component: SettingsPage,
});

const languages = [
  { label: "English", value: "en" },
  { label: "العربية", value: "ar" },
] as const;

function SettingsPage() {
  const { settings, pin, people } = useAccount();
  const owner = useOwner();
  const [view, setView] = useState<
    "business" | "help" | "two-factor" | "old-pin" | "new-pin" | null
  >(null);
  const router = useRouter();
  const lang = useLang();
  const [confirming, setConfirming] = useState(false);
  const close = () => setView(null);
  const back = () => void router.navigate({ to: "/" });
  useBackButton(back, !view, { web: false });
  const turnOffTwoStep = () => {
    setSetting("twoFactor", false);
    toast(t("Two-step login is off"));
  };

  if (view === "business") return <BusinessName onClose={close} />;
  if (view === "help") return <Help onBack={close} />;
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
    <div className="space-y-6">
      <BackTitle title={t("Settings")} onBack={back} />

      <div className="flex items-center gap-4 px-1">
        <Initials name={owner.name} className="size-14 text-base" />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold break-words">{t(owner.name)}</p>
          <p className="text-sm break-words text-muted-foreground">{owner.email}</p>
        </div>
      </div>

      <ListGroup title={t("Business")}>
        <button onClick={() => setView("business")} className={listRow}>
          <RowText label={t("Business name")} value={businessOf(owner)} />
        </button>
        <Link to="/account" className={listRow}>
          <RowText label={t("Account details")} />
        </Link>
        <Link to="/people" className={listRow}>
          <RowText label={t("Contacts")} value={people.length} />
        </Link>
      </ListGroup>

      <ListGroup title={t("Security")}>
        <div className="flex min-h-14 items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="text-base font-semibold">{t("Two-step login")}</p>
            <p className="text-sm text-muted-foreground">
              {t("You'll type a code from your phone when you log in")}
            </p>
          </div>
          <Toggle
            checked={settings.twoFactor}
            onChange={() => {
              if (settings.twoFactor) return setConfirming(true);
              setSetting("twoFactor", true);
              toast(t("Two-step login is on"));
            }}
            label={t("Two-step login")}
          />
        </div>
        <button onClick={() => setView(pin ? "old-pin" : "new-pin")} className={listRow}>
          <RowText label={t(pin ? "Change PIN" : "Create PIN")} />
        </button>
      </ListGroup>

      <section>
        <h2 className="mb-2 px-1 text-sm font-semibold text-muted-foreground">{t("Language")}</h2>
        <Choices options={languages} value={lang} onChange={setLang} />
      </section>

      <ListGroup title={t("More")}>
        <button onClick={() => setView("help")} className={listRow}>
          <RowText label={t("Help")} />
        </button>
        <Link to="/preview" className={listRow}>
          <RowText label={t("Demo tools")} />
        </Link>
      </ListGroup>

      <button
        onClick={() => {
          void router.navigate({ to: "/" });
          openSession(null);
        }}
        className="btn-quiet"
      >
        <SignOutIcon className="size-4" /> {t("Log out")}
      </button>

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

function BusinessName({ onClose }: { onClose: () => void }) {
  const owner = useOwner();
  const [name, setName] = useState(businessOf(owner));
  const [tried, setTried] = useState(false);
  useBackButton(onClose, true);

  return (
    <form
      data-focus-flow
      className="flow"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!name.trim()) return;
        // Saved only when it changed, so the sample name still follows the language.
        if (name.trim() !== businessOf(owner)) setBusiness(name.trim());
        toast(t("Business name saved"));
        onClose();
      }}
    >
      <BackTitle title={t("Business name")} onBack={onClose} />
      <div className="mt-5">
        <Field
          label={t("Business name")}
          autoComplete="organization"
          autoCapitalize="words"
          maxLength={60}
          hint={t("Clients see it on your invoices")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={tried && !name.trim() && t("Enter your business name")}
        />
      </div>
      <BottomBar>
        <button type="submit" className="btn-form">
          {t("Save")}
        </button>
      </BottomBar>
    </form>
  );
}

const questions = [
  [
    "How do I get paid?",
    "Send an invoice, or share your account details. Your client pays with CliQ or by bank transfer.",
  ],
  [
    "A client paid, but the invoice says Not paid",
    "They may have left out the invoice number. Open the invoice and tap Yes, match it.",
  ],
  [
    "How long does a transfer take?",
    "CliQ and Wared accounts get it right away. Other banks take 1–2 business days.",
  ],
  [
    "I sent money to the wrong contact",
    "A transfer can't be taken back in the app. Call the contact and ask them to send it back.",
  ],
  [
    "I forgot my PIN",
    "Log out, tap Forgot password and set a new password. Then you choose a new PIN.",
  ],
] as const;

function Help({ onBack }: { onBack: () => void }) {
  useBackButton(onBack, true);
  return (
    <div data-focus-flow className="flow">
      <BackTitle title={t("Help")} onBack={onBack} />
      <dl className="mt-4 divide-y divide-border rounded-2xl bg-card px-5 shadow-card">
        {questions.map(([question, answer]) => (
          <div key={question} className="py-4">
            <dt className="text-base font-semibold">{t(question)}</dt>
            <dd className="mt-1 text-sm text-muted-foreground">{t(answer)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
