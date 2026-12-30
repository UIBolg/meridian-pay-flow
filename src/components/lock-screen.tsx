import { useState } from "react";
import { FaceIcon, FingerprintIcon, LogoMark } from "@/components/icons";
import { Title } from "@/components/kit";
import { OwnerCheck } from "@/components/owner-check";
import { PinCheck } from "@/components/pin-check";
import { useAccount } from "@/lib/account";
import { t } from "@/lib/i18n";
import { leaveApp, isNative, useBackButton, usesFace } from "@/lib/native";
import { openSession, unlock, useUser } from "@/lib/user";

/** For someone who already logged in on this phone. Face ID or the PIN is enough, or the password. */
export function LockScreen() {
  const user = useUser();
  const { pin } = useAccount();
  const [asking, setAsking] = useState(false);
  const [typing, setTyping] = useState(false);
  // There is nothing to go back to until it is unlocked.
  useBackButton(() => isNative && leaveApp(), !typing);

  const usePassword = () => {
    setAsking(false);
    openSession(null);
  };

  if (typing) return <PinCheck onPass={unlock} onBack={() => setTyping(false)} />;

  const Icon = usesFace ? FaceIcon : FingerprintIcon;
  return (
    <div className="flow">
      <div className="my-auto py-5 text-center">
        {/* The splash screen shrinks into this. */}
        <span
          data-splash-target
          className="mx-auto grid size-20 place-items-center rounded-2xl bg-primary text-primary-foreground"
        >
          <LogoMark className="size-11" />
        </span>
        <Title className="mt-5 text-2xl text-balance break-words">
          {t("Welcome back, {name}", { name: t(user?.name ?? "").split(" ")[0] ?? "" })}
        </Title>
        <p className="mt-1 text-sm text-muted-foreground">{t("Your account is locked")}</p>
      </div>
      <button onClick={() => setAsking(true)} className="btn-form">
        <Icon /> {t(usesFace ? "Unlock with Face ID" : "Unlock with your fingerprint")}
      </button>
      <button
        onClick={usePassword}
        className="press mt-1 h-12 w-full rounded-xl text-sm font-bold text-accent"
      >
        {t("Log in with a password")}
      </button>
      <OwnerCheck
        overLock
        open={asking}
        detail={t("To open your account")}
        onClose={() => setAsking(false)}
        onPass={unlock}
        // A PIN can't be created here, or anyone could make one and get in.
        other={pin ? undefined : t("Use password instead")}
        onUsePin={
          pin
            ? () => {
                setAsking(false);
                setTyping(true);
              }
            : usePassword
        }
      />
    </div>
  );
}
