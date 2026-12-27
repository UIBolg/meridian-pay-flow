import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { LogoMark } from "@/components/icons";
import { ButtonArrow, Panel } from "@/components/kit";
import { LogIn } from "@/components/log-in";
import { SignUp } from "@/components/sign-up";
import { isArabic, setLang, t } from "@/lib/i18n";
import { sampleUser } from "@/lib/mock-data";
import { openSession } from "@/lib/user";

/** Everything a signed-out person can see. */
export function Welcome() {
  const [view, setView] = useState<"sign-up" | "log-in" | null>(null);
  /** Typed while signing up, so it is ready on the login screen. */
  const [email, setEmail] = useState("");
  const router = useRouter();

  const enter = (id: string) => {
    void router.navigate({ to: "/" });
    openSession(id);
  };
  const logIn = (typed: string) => {
    setEmail(typed);
    setView("log-in");
  };

  if (view === "sign-up")
    return <SignUp onBack={() => setView(null)} onLogIn={logIn} onDone={enter} />;
  if (view === "log-in")
    return (
      <LogIn
        startEmail={email}
        onBack={() => setView(null)}
        onSignUp={() => setView("sign-up")}
        onDone={enter}
      />
    );

  return (
    <div className="flex min-h-full flex-col">
      <button
        lang={isArabic() ? "en" : "ar"}
        onClick={() => setLang(isArabic() ? "en" : "ar")}
        className="press -mt-1 -me-1 h-11 self-end rounded-full px-3 text-sm font-semibold text-accent"
      >
        {isArabic() ? "English" : "العربية"}
      </button>
      <Panel className="mt-3 flex flex-1 flex-col items-center justify-center py-10 text-center">
        <span className="grid size-20 place-items-center rounded-3xl bg-primary-soft">
          <LogoMark className="size-11" />
        </span>
        <h1 className="mt-6 text-2xl font-bold">{t("Wared")}</h1>
        <p className="mt-2 text-sm text-balance text-primary-muted">
          {t("Send invoices, get paid and see where your money goes.")}
        </p>
      </Panel>
      <button onClick={() => setView("sign-up")} className="btn-main group mt-5 shrink-0">
        {t("Create account")}
        <ButtonArrow />
      </button>
      <button onClick={() => logIn("")} className="btn-quiet mt-3 shrink-0">
        {t("Log in")}
      </button>
      <button
        onClick={() => enter(sampleUser.id)}
        className="press mt-1 h-12 w-full shrink-0 rounded-full text-sm font-bold"
      >
        {t("Try the sample account")}
      </button>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        {t("Demo: no real money moves.")}
      </p>
    </div>
  );
}
