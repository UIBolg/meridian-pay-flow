import { useState } from "react";
import { LogoMark } from "@/components/icons";
import { ButtonArrow } from "@/components/kit";
import { PinCheck } from "@/components/pin-check";
import { resetAccount, setSignedOut, useAccount } from "@/lib/account";
import { t } from "@/lib/i18n";
import { owner } from "@/lib/mock-data";

/** What a signed-out person sees. */
export function Welcome() {
  const { pin } = useAccount();
  const [checking, setChecking] = useState(false);

  if (checking)
    return (
      <PinCheck
        detail={t("To sign in as {name}", { name: t(owner.name) })}
        onBack={() => setChecking(false)}
        onPass={() => setSignedOut(false)}
      />
    );

  return (
    <div className="flex min-h-full flex-col justify-center text-center">
      <span className="mx-auto grid size-20 place-items-center rounded-3xl bg-primary text-primary-foreground">
        <LogoMark className="size-11" />
      </span>
      <h1 className="mt-6 text-2xl font-bold">{t("Wared")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("You're signed out")}</p>
      <button
        onClick={() => (pin ? setChecking(true) : setSignedOut(false))}
        className="btn-main group mt-10"
      >
        {t("Sign in")}
        <ButtonArrow />
      </button>
      {pin && (
        <button
          onClick={() => resetAccount()}
          className="press mt-2 h-12 w-full rounded-full text-sm font-bold"
        >
          {t("Forgot your PIN? Start the demo again")}
        </button>
      )}
    </div>
  );
}
