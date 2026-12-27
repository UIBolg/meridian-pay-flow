import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckIcon } from "@/components/icons";
import {
  ButtonArrow,
  CodeField,
  DetailRow,
  Details,
  Field,
  Panel,
  PasswordField,
  StepTitle,
} from "@/components/kit";
import { t, westernDigits } from "@/lib/i18n";
import { successFeedback, useBackButton } from "@/lib/native";
import { checkCode, register, sendSignUpCode, sentCode, type Problem } from "@/lib/user";

const blank = {
  step: 0,
  name: "",
  email: "",
  password: "",
  /** The email the code was sent to. */
  sentTo: "",
  code: "",
  business: "",
  phone: "",
  cliqName: "",
  /** Until the person edits the CliQ name, it follows the business name. */
  ownCliqName: false,
};
type Draft = typeof blank;

/** Kept while the app is open, so leaving halfway loses nothing. Never saved, because of the password. */
let kept: Draft = blank;

const titles = ["Your details", "Check your email", "Your business"];
const RESEND_SECONDS = 30;

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);
const isStrong = (text: string) => text.length >= 8 && /\p{L}/u.test(text) && /\p{N}/u.test(text);
const toCliqName = (text: string) =>
  westernDigits(text)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);

/** Problems that belong to the whole form, not to one field. */
const general: Partial<Record<Problem, string>> = {
  offline: "You're offline. Connect to the internet and try again.",
  failed: "Your account couldn't be saved. Try again.",
};

/** Registration: details, email code, business profile, then a success screen. */
export function SignUp({
  onBack,
  onLogIn,
  onDone,
}: {
  onBack: () => void;
  onLogIn: () => void;
  onDone: (userId: string) => void;
}) {
  const [draft, setDraft] = useState(kept);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const { step } = draft;
  const email = draft.email.trim().toLowerCase();

  const change = (next: Partial<Draft>) => {
    kept = { ...kept, ...next };
    setDraft(kept);
    setProblem(null);
  };
  const goTo = (next: number) => {
    setTried(false);
    change({ step: next });
  };
  const back = () => {
    if (busy) return;
    if (step === 0) onBack();
    else goTo(step - 1);
  };
  useBackButton(userId ? () => onDone(userId) : back, true);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step, userId]);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // Takes the person to the first field that needs fixing.
  const [attempts, setAttempts] = useState(0);
  useEffect(() => {
    if (attempts) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempts]);

  const errors = {
    name: !draft.name.trim() && t("Enter your name"),
    email:
      (!email && t("Enter your email")) ||
      (!isEmail(email) && t("Check the email. It should look like name@example.com")) ||
      (problem === "email-used" &&
        t("This email already has an account. Log in or use another one")),
    password:
      (!draft.password && t("Enter a password")) ||
      (!isStrong(draft.password) && t("Use at least 8 characters, with letters and a number")),
    code:
      (draft.code.length < 6 && t("Enter all 6 digits")) ||
      (problem === "code-wrong" && t("That code isn't right. Check it and try again")) ||
      (problem === "code-old" && t("This code has expired. Tap “Send a new code”")),
    business: !draft.business.trim() && t("Enter your business name"),
    phone:
      (!draft.phone && t("Enter your mobile number")) ||
      (!/^07\d{8}$/.test(draft.phone) && t("Enter 10 digits, starting with 07")),
    cliqName:
      (!draft.cliqName && t("Enter a CliQ name")) ||
      (draft.cliqName.length < 3 && t("Use 3 to 10 English letters or numbers")) ||
      (problem === "cliq-used" && t("Someone already uses this name. Try another one")),
  };
  const fields = [
    ["name", "email", "password"],
    ["code"],
    ["business", "phone", "cliqName"],
  ] as const;

  const run = async (work: () => Promise<Problem | null>) => {
    setBusy(true);
    setProblem(null);
    const found = await work();
    setBusy(false);
    setProblem(found);
    if (found) setAttempts((n) => n + 1);
    return !found;
  };

  const send = async () => {
    if (!(await run(() => sendSignUpCode(email)))) return false;
    change({ sentTo: email, code: "" });
    setTried(false);
    setWait(RESEND_SECONDS);
    return true;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    // A problem from the last try is cleared by trying again.
    const stop = fields[step]!.some((f) => errors[f]) && !problem;
    if (stop) return setAttempts((n) => n + 1);

    if (step === 0) {
      // Coming back without changing the email keeps the code that was already sent.
      if ((email === draft.sentTo && sentCode(email)) || (await send())) goTo(1);
    } else if (step === 1) {
      if (await run(() => checkCode(email, draft.code))) goTo(2);
    } else {
      await run(async () => {
        const answer = await register(
          {
            name: draft.name.trim(),
            email,
            business: draft.business.trim(),
            phone: draft.phone,
            cliqName: draft.cliqName,
          },
          draft.password,
        );
        if ("problem" in answer) return answer.problem;
        successFeedback();
        setUserId(answer.user.id);
        kept = blank;
        return null;
      });
    }
  };

  if (userId)
    return (
      <div>
        <Panel className="py-8 text-center">
          <span className="animate-pop mx-auto grid size-16 place-items-center rounded-full bg-success text-success-foreground">
            <CheckIcon className="size-8" />
          </span>
          <h1 className="mt-5 text-xl font-bold">{t("Your account is ready")}</h1>
          <p className="mt-2 truncate text-sm text-primary-muted">
            {t("Welcome, {name}", { name: draft.name.trim() })}
          </p>
        </Panel>
        <Details>
          <DetailRow label={t("Business")}>{draft.business.trim()}</DetailRow>
          <DetailRow label={t("Email")}>{email}</DetailRow>
          <DetailRow label={t("Mobile number")}>
            <span dir="ltr">{draft.phone}</span>
          </DetailRow>
          <DetailRow label={t("Your CliQ name")}>{draft.cliqName}</DetailRow>
        </Details>
        <button onClick={() => onDone(userId)} className="btn-main group mt-5">
          {t("Go to Home")}
          <ButtonArrow />
        </button>
      </div>
    );

  const demoCode = sentCode(email);

  return (
    <form ref={form} noValidate onSubmit={(e) => void submit(e)}>
      <StepTitle title={t(titles[step]!)} step={step} all={titles.length} onBack={back} />

      <div key={step} className="mt-5 space-y-5">
        {step === 0 && (
          <>
            <Field
              label={t("Full name")}
              autoComplete="name"
              autoCapitalize="words"
              maxLength={60}
              disabled={busy}
              value={draft.name}
              onChange={(e) => change({ name: e.target.value })}
              error={tried && errors.name}
            />
            <Field
              label={t("Email")}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              dir="ltr"
              maxLength={100}
              placeholder="name@example.com"
              disabled={busy}
              value={draft.email}
              onChange={(e) => change({ email: e.target.value })}
              error={tried && errors.email}
            />
            <PasswordField
              label={t("Password")}
              autoComplete="new-password"
              hint={t("At least 8 characters, with letters and a number")}
              disabled={busy}
              value={draft.password}
              onChange={(e) => change({ password: e.target.value })}
              error={tried && errors.password}
            />
          </>
        )}

        {step === 1 && (
          <>
            <p className="text-sm break-words text-muted-foreground">
              {t("Type the code we sent to {email}", { email })}
            </p>
            <CodeField
              value={draft.code}
              onChange={(code) => change({ code })}
              disabled={busy}
              error={tried && errors.code}
            />
            {demoCode && (
              <div className="rounded-2xl bg-accent-soft px-5 py-4 text-sm">
                <p className="font-semibold">
                  {t("Your code is")} <span dir="ltr">{demoCode}</span>
                </p>
                <p className="text-xs">{t("Demo: no email is sent, so the code is here.")}</p>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <Field
              label={t("Business name")}
              autoComplete="organization"
              autoCapitalize="words"
              maxLength={60}
              hint={t("Clients see it on your invoices")}
              disabled={busy}
              value={draft.business}
              onChange={(e) =>
                change({
                  business: e.target.value,
                  ...(!draft.ownCliqName && { cliqName: toCliqName(e.target.value) }),
                })
              }
              error={tried && errors.business}
            />
            <Field
              label={t("Mobile number")}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              dir="ltr"
              maxLength={10}
              placeholder="07XXXXXXXX"
              disabled={busy}
              value={draft.phone}
              onChange={(e) => change({ phone: westernDigits(e.target.value).replace(/\D/g, "") })}
              error={tried && errors.phone}
            />
            <Field
              label={t("CliQ name")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              dir="ltr"
              maxLength={10}
              hint={t("Clients type it in their bank app to pay you")}
              disabled={busy}
              value={draft.cliqName}
              onChange={(e) =>
                change({ cliqName: toCliqName(e.target.value), ownCliqName: e.target.value !== "" })
              }
              error={tried && errors.cliqName}
            />
          </>
        )}
      </div>

      <p role="alert" className="mt-5 text-sm font-semibold text-destructive empty:hidden">
        {problem && general[problem] && t(general[problem])}
        {/* Only when the same email signed up in another window meanwhile. */}
        {step === 2 && problem === "email-used" && errors.email}
      </p>
      <button type="submit" aria-disabled={busy} className="btn-main group mt-5">
        {t(step === 2 ? "Create account" : "Continue")}
        <ButtonArrow busy={busy} />
      </button>

      {step === 0 && (
        <>
          <button
            type="button"
            onClick={onLogIn}
            className="press mt-1 h-12 w-full rounded-full text-sm font-bold"
          >
            {t("I already have an account")}
          </button>
          <p className="mt-1 text-center text-xs text-balance text-muted-foreground">
            {t("Demo: this isn't a secure login. Don't use a password you use elsewhere.")}
          </p>
        </>
      )}
      {step === 1 && (
        <button
          type="button"
          disabled={wait > 0 || busy}
          onClick={() => void send()}
          className="press mt-1 h-12 w-full rounded-full text-sm font-bold disabled:text-muted-foreground"
        >
          {wait > 0 ? t("Send a new code in {n} s", { n: wait }) : t("Send a new code")}
        </button>
      )}
    </form>
  );
}
