import { useEffect, useState, type FormEvent } from "react";
import { CodeFields, ResendButton, SubmitButton, SuccessPanel } from "@/components/form-parts";
import { BottomBar, DetailRow, Details, Field, PasswordField, StepTitle } from "@/components/kit";
import {
  cleanEmail,
  cliqNameError,
  codeError,
  emailError,
  newPasswordError,
  phoneError,
  RESEND_SECONDS,
  toCliqName,
  toPhone,
  useAsyncForm,
  useCountdown,
} from "@/lib/form";
import { t } from "@/lib/i18n";
import { successFeedback, useBackButton } from "@/lib/native";
import { checkCode, register, sendCode, sentCode } from "@/lib/user";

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
/** Registration: details, email code, business profile, then a success screen. */
export function SignUp({
  onBack,
  onLogIn,
  onDone,
}: {
  onBack: () => void;
  onLogIn: (email: string) => void;
  onDone: (userId: string) => void;
}) {
  const [draft, setDraft] = useState(kept);
  const [userId, setUserId] = useState<string | null>(null);
  const [seconds, setSeconds] = useCountdown();
  const { form, tried, busy, problem, clearProblem, startOver, ready, run } = useAsyncForm();
  const { step } = draft;
  const email = cleanEmail(draft.email);

  const change = (next: Partial<Draft>) => {
    kept = { ...kept, ...next };
    setDraft(kept);
    clearProblem();
  };
  const goTo = (next: number) => {
    startOver();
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

  const errors = {
    name: !draft.name.trim() && t("Enter your name"),
    email:
      emailError(email) ||
      (problem === "email-used" &&
        t("This email already has an account. Log in or use another email")),
    password: newPasswordError(draft.password),
    code: codeError(draft.code, problem),
    business: !draft.business.trim() && t("Enter your business name"),
    phone: (!draft.phone && t("Enter your mobile number")) || phoneError(draft.phone),
    cliqName:
      cliqNameError(draft.cliqName) ||
      (problem === "cliq-used" && t("Someone already uses this name. Try another one")),
  };
  const fields = [
    ["name", "email", "password"],
    ["code"],
    ["business", "phone", "cliqName"],
  ] as const;

  const send = async () => {
    if (!(await run(() => sendCode(email, "sign-up")))) return false;
    change({ sentTo: email, code: "" });
    startOver();
    setSeconds(RESEND_SECONDS);
    return true;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready(fields[step]!.map((f) => errors[f]))) return;

    if (step === 0) {
      // Coming back without changing the email keeps the code that was already sent.
      if ((email === draft.sentTo && sentCode(email, "sign-up")) || (await send())) goTo(1);
    } else if (step === 1) {
      if (await run(() => checkCode(email, "sign-up", draft.code))) goTo(2);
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
      <div className="flow">
        <SuccessPanel
          title={t("Your account is ready")}
          detail={t("Welcome, {name}", { name: draft.name.trim() })}
        />
        <Details>
          <DetailRow label={t("Business")}>{draft.business.trim()}</DetailRow>
          <DetailRow label={t("Email")}>{email}</DetailRow>
          <DetailRow label={t("Mobile number")}>
            <span dir="ltr">{draft.phone}</span>
          </DetailRow>
          <DetailRow label={t("Your CliQ name")}>{draft.cliqName}</DetailRow>
        </Details>
        <BottomBar>
          <button onClick={() => onDone(userId)} className="btn-form">
            {t("Go to Home")}
          </button>
        </BottomBar>
      </div>
    );

  return (
    <form ref={form} data-focus-flow className="flow" noValidate onSubmit={(e) => void submit(e)}>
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
          <CodeFields
            detail={t("Type the code we sent to {email}", { email })}
            demoCode={sentCode(email, "sign-up")}
            value={draft.code}
            onChange={(code) => change({ code })}
            disabled={busy}
            error={tried && errors.code}
          />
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
              placeholder="07XXXXXXXX"
              disabled={busy}
              value={draft.phone}
              onChange={(e) => change({ phone: toPhone(e.target.value) })}
              error={tried && errors.phone}
            />
            <Field
              label={t("CliQ name")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              dir="ltr"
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

      {step === 0 && (
        <>
          <button
            type="button"
            onClick={() => onLogIn(draft.email)}
            className="press mt-3 h-12 w-full rounded-full text-sm font-bold"
          >
            {t("I already have an account")}
          </button>
          <p className="mt-1 text-center text-xs text-balance text-muted-foreground">
            {t("Demo: this login isn't secure. Don't use a real password.")}
          </p>
        </>
      )}
      {step === 1 && (
        <div className="mt-3">
          <ResendButton seconds={seconds} busy={busy} onClick={() => void send()} />
        </div>
      )}

      <BottomBar>
        {/* Only when the same email signed up in another window meanwhile. */}
        {step === 2 && problem === "email-used" && (
          <p role="alert" className="mb-3 text-sm font-semibold text-destructive">
            {errors.email}
          </p>
        )}
        <SubmitButton busy={busy} problem={problem}>
          {t(step === 2 ? "Create account" : "Continue")}
        </SubmitButton>
      </BottomBar>
    </form>
  );
}
