import { useEffect, useState, type FormEvent } from "react";
import { CodeFields, ResendButton, SubmitButton, SuccessPanel } from "@/components/form-parts";
import { LogoMark } from "@/components/icons";
import { BottomBar, BackTitle, Field, PasswordField, StepTitle } from "@/components/kit";
import { forgetPin, wantsLogInCode } from "@/lib/account";
import {
  cleanEmail,
  codeError,
  emailError,
  newPasswordError,
  RESEND_SECONDS,
  useAsyncForm,
  useCountdown,
} from "@/lib/form";
import { isArabic, setLang, t } from "@/lib/i18n";
import { samplePassword, sampleUser } from "@/lib/mock-data";
import { successFeedback, useBackButton } from "@/lib/native";
import { changePassword, checkCode, logIn, sendCode, sentCode, type User } from "@/lib/user";

/** The first screen: email and password, then a code from the phone when two-factor authentication is on. */
export function LogIn({
  startEmail,
  onSignUp,
  onDone,
}: {
  startEmail: string;
  onSignUp: () => void;
  onDone: (userId: string) => void;
}) {
  const [email, setEmail] = useState(startEmail);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  /** Set once the password is right and a code is still needed. */
  const [user, setUser] = useState<User | null>(null);
  const [resetting, setResetting] = useState(false);
  const [seconds, setSeconds] = useCountdown();
  const { form, tried, busy, problem, clearProblem, startOver, ready, run } = useAsyncForm();
  const typed = cleanEmail(email);

  const back = () => {
    if (busy) return;
    setUser(null);
    setCode("");
    startOver();
  };
  useBackButton(back, !!user);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [user, resetting]);

  if (resetting)
    return (
      <ResetPassword
        startEmail={email}
        onBack={() => setResetting(false)}
        onDone={(changed) => {
          setEmail(changed);
          setPassword("");
          startOver();
          setResetting(false);
        }}
      />
    );

  const errors = user
    ? { code: codeError(code, problem) }
    : {
        email: emailError(typed),
        password:
          (!password && t("Enter a password")) ||
          (problem === "log-in-wrong" &&
            t("The email or password is wrong. Check both and try again")),
      };

  const send = () =>
    run(async () => {
      const found = await sendCode(typed, "log-in");
      if (!found) {
        setCode("");
        setSeconds(RESEND_SECONDS);
      }
      return found;
    });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready(Object.values(errors))) return;
    if (user) {
      if (await run(() => checkCode(typed, "log-in", code))) onDone(user.id);
      return;
    }
    let found: User | null = null;
    const right = await run(async () => {
      const answer = await logIn(typed, password);
      if ("problem" in answer) return answer.problem;
      found = answer.user;
      return wantsLogInCode(found.id) ? sendCode(typed, "log-in") : null;
    });
    if (!right || !found) return;
    const { id } = found as User;
    if (!wantsLogInCode(id)) return onDone(id);
    setSeconds(RESEND_SECONDS);
    startOver();
    setUser(found);
  };

  return (
    <form
      ref={form}
      data-focus-flow={!!user || undefined}
      className="flow"
      noValidate
      onSubmit={(e) => void submit(e)}
    >
      {user ? (
        <BackTitle title={t("Check your phone")} onBack={back} />
      ) : (
        <header className="text-center">
          <button
            type="button"
            lang={isArabic() ? "en" : "ar"}
            onClick={() => setLang(isArabic() ? "en" : "ar")}
            className="press -mt-1 -me-1 ms-auto block h-11 rounded-xl px-3 text-sm font-semibold text-accent"
          >
            {isArabic() ? "English" : "العربية"}
          </button>
          {/* The splash screen shrinks into this. */}
          <span
            data-splash-target
            className="mx-auto mt-1 grid size-20 place-items-center rounded-3xl bg-primary text-primary-foreground"
          >
            <LogoMark className="size-11" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">{t("Welcome to Wared")}</h1>
          <p className="mt-1 text-sm text-balance text-muted-foreground">
            {t("Send invoices, get paid and see where your money goes.")}
          </p>
        </header>
      )}

      {user ? (
        <div key="code" className="mt-5 space-y-5">
          <CodeFields
            detail={t("Type the code we sent to your phone")}
            demoCode={sentCode(typed, "log-in")}
            value={code}
            onChange={(next) => {
              setCode(next);
              clearProblem();
            }}
            disabled={busy}
            error={tried && !!errors.code && errors.code}
          />
        </div>
      ) : (
        <div key="details">
          <div className="mt-5 space-y-5">
            <Field
              label={t("Email")}
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              dir="ltr"
              maxLength={100}
              placeholder="name@example.com"
              disabled={busy}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearProblem();
              }}
              error={tried && errors.email}
            />
            <PasswordField
              label={t("Password")}
              autoComplete="current-password"
              disabled={busy}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearProblem();
              }}
              error={tried && errors.password}
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => setResetting(true)}
            className="press -mb-3 -ms-3 mt-1 h-11 px-3 text-sm font-semibold text-accent"
          >
            {t("Forgot password?")}
          </button>
        </div>
      )}

      {user ? (
        <>
          <div className="mt-3">
            <ResendButton seconds={seconds} busy={busy} onClick={() => void send()} />
          </div>
          <BottomBar>
            <SubmitButton busy={busy} problem={problem}>
              {t("Log in")}
            </SubmitButton>
          </BottomBar>
        </>
      ) : (
        // Three buttons are too tall to stay in view on a small phone, so these end the screen.
        <div className="mt-auto pt-5">
          <SubmitButton busy={busy} problem={problem}>
            {t("Log in")}
          </SubmitButton>
          <button type="button" disabled={busy} onClick={onSignUp} className="btn-form-quiet mt-3">
            {t("Create account")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDone(sampleUser.id)}
            className="press mt-1 h-12 w-full rounded-xl text-sm font-bold"
          >
            {t("Try the sample account")}
          </button>
          <p className="mt-1 text-center text-xs text-balance break-words text-muted-foreground">
            {t("Demo: the sample account is {email} with the password {password}", {
              email: sampleUser.email,
              password: samplePassword,
            })}
          </p>
        </div>
      )}
    </form>
  );
}

const titles = ["Reset password", "Check your email", "Set password"];

/** Forgot password: email, code, new password, then a success screen. */
function ResetPassword({
  startEmail,
  onBack,
  onDone,
}: {
  startEmail: string;
  onBack: () => void;
  onDone: (email: string) => void;
}) {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState(startEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [done, setDone] = useState(false);
  const [seconds, setSeconds] = useCountdown();
  const { form, tried, busy, problem, clearProblem, startOver, ready, run } = useAsyncForm();
  const typed = cleanEmail(email);

  const goTo = (next: number) => {
    startOver();
    setStep(next);
  };
  const back = () => {
    if (busy) return;
    if (step === 0) onBack();
    else goTo(step - 1);
  };
  useBackButton(done ? () => onDone(typed) : back, true);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step, done]);

  if (done)
    return (
      <div className="flow">
        <SuccessPanel
          title={t("Password changed")}
          detail={t("You'll choose a new PIN the next time you send money.")}
        />
        <BottomBar>
          <button onClick={() => onDone(typed)} className="btn-form">
            {t("Log in")}
          </button>
        </BottomBar>
      </div>
    );

  const errors = {
    email:
      emailError(typed) ||
      (problem === "no-account" && t("No account uses this email. Check it or create an account")),
    code: codeError(code, problem),
    password: newPasswordError(password),
    again:
      (!again && t("Type the new password again")) ||
      (again !== password && t("The passwords are different. Type the same one twice")),
  };
  const fields = [["email"], ["code"], ["password", "again"]] as const;

  const send = async () => {
    if (!(await run(() => sendCode(typed, "reset")))) return false;
    setCode("");
    startOver();
    setSeconds(RESEND_SECONDS);
    return true;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready(fields[step]!.map((f) => errors[f]))) return;
    if (step === 0) {
      // Coming back without changing the email keeps the code that was already sent.
      if (sentCode(typed, "reset") || (await send())) goTo(1);
    } else if (step === 1) {
      if (await run(() => checkCode(typed, "reset", code))) goTo(2);
    } else {
      await run(async () => {
        const answer = await changePassword(typed, password);
        if ("problem" in answer) return answer.problem;
        forgetPin(answer.user.id);
        successFeedback();
        setDone(true);
        return null;
      });
    }
  };

  return (
    <form ref={form} data-focus-flow className="flow" noValidate onSubmit={(e) => void submit(e)}>
      <StepTitle title={t(titles[step]!)} step={step} all={titles.length} onBack={back} />
      <div key={step} className="mt-5 space-y-5">
        {step === 0 && (
          <>
            <p className="text-sm text-muted-foreground">
              {t("We'll send a code to your email, so you can choose a new password.")}
            </p>
            <Field
              label={t("Email")}
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              dir="ltr"
              maxLength={100}
              placeholder="name@example.com"
              disabled={busy}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearProblem();
              }}
              error={tried && errors.email}
            />
          </>
        )}
        {step === 1 && (
          <CodeFields
            detail={t("Type the code we sent to {email}", { email: typed })}
            demoCode={sentCode(typed, "reset")}
            value={code}
            onChange={(next) => {
              setCode(next);
              clearProblem();
            }}
            disabled={busy}
            error={tried && errors.code}
          />
        )}
        {step === 2 && (
          <>
            <PasswordField
              label={t("New password")}
              autoComplete="new-password"
              hint={t("At least 8 characters, with letters and a number")}
              disabled={busy}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearProblem();
              }}
              error={tried && errors.password}
            />
            <PasswordField
              label={t("Repeat the new password")}
              autoComplete="new-password"
              disabled={busy}
              value={again}
              onChange={(e) => {
                setAgain(e.target.value);
                clearProblem();
              }}
              error={tried && errors.again}
            />
          </>
        )}
      </div>
      {step === 1 && (
        <div className="mt-3">
          <ResendButton seconds={seconds} busy={busy} onClick={() => void send()} />
        </div>
      )}
      <BottomBar>
        <SubmitButton busy={busy} problem={problem}>
          {t(["Send code", "Continue", "Save password"][step]!)}
        </SubmitButton>
      </BottomBar>
    </form>
  );
}
