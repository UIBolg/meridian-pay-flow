import { useEffect, useRef, useState } from "react";
import { CheckIcon, FaceIcon, FingerprintIcon } from "@/components/icons";
import { PopUp } from "@/components/kit";
import { t } from "@/lib/i18n";
import { checkOwner, isNative, tapFeedback, usesFace } from "@/lib/native";
import { cn } from "@/lib/utils";

type Props = {
  /** What is being confirmed, like "JD 45.000 to Omar Khalil". */
  detail: string;
  onPass: () => void;
  onUsePin: () => void;
  /** What the second button says when there is no PIN to use. */
  other?: string | undefined;
  onClose: () => void;
};

/**
 * Face ID or fingerprint before anything sensitive. The installed app asks the phone. A browser
 * can't, so there it is a sample, and it says so.
 */
export function OwnerCheck({
  open,
  overLock = false,
  ...props
}: Props & { open: boolean; overLock?: boolean }) {
  return (
    <PopUp overLock={overLock} title={title()} open={open} onClose={props.onClose}>
      <Check {...props} />
    </PopUp>
  );
}

const title = () => t(usesFace ? "Confirm with Face ID" : "Confirm with your fingerprint");

function Check({ detail, onPass, onUsePin, other = t("Use PIN instead") }: Props) {
  const [state, setState] = useState<"waiting" | "failed" | "done">("waiting");
  const latest = useRef({ detail, onPass, onUsePin });
  useEffect(() => {
    latest.current = { detail, onPass, onUsePin };
  });

  useEffect(() => {
    if (state === "failed") return;
    if (state === "done") {
      // Long enough to see the check mark.
      const timer = setTimeout(() => latest.current.onPass(), 600);
      return () => clearTimeout(timer);
    }
    if (isNative) {
      let left = false;
      void checkOwner(latest.current.detail, t("Cancel")).then((answer) => {
        if (left) return;
        if (answer === "none") latest.current.onUsePin();
        else setState(answer === "yes" ? "done" : "failed");
      });
      return () => {
        left = true;
      };
    }
    // The fingerprint sample waits for a touch.
    if (!usesFace) return;
    const timer = setTimeout(() => setState("done"), 1600);
    return () => clearTimeout(timer);
  }, [state]);

  const done = state === "done";
  const Icon = done ? CheckIcon : usesFace ? FaceIcon : FingerprintIcon;
  const touch = !isNative && !usesFace && state === "waiting";
  const badge = cn(
    "mx-auto mt-6 grid size-24 place-items-center rounded-full",
    done ? "animate-pop bg-success text-success-foreground" : "bg-accent-soft text-accent",
  );
  const icon = (
    <Icon className={cn("size-12", state === "waiting" && !touch && "motion-safe:animate-pulse")} />
  );

  return (
    <div className="text-center">
      <p className="text-xl font-bold">{title()}</p>
      <p className="mt-1 text-sm break-words text-muted-foreground">{detail}</p>
      {touch ? (
        <button
          onClick={() => {
            tapFeedback();
            setState("done");
          }}
          aria-label={t("Touch the fingerprint")}
          className={cn("press", badge)}
        >
          {icon}
        </button>
      ) : (
        <span key={state} className={badge}>
          {icon}
        </span>
      )}
      <p role="status" className="mt-4 text-sm font-semibold">
        {done
          ? t("Confirmed")
          : state === "failed"
            ? t("That didn't work. Try again.")
            : t(usesFace ? "Looking for your face" : "Touch the fingerprint")}
      </p>
      {!isNative && (
        <p className="mt-1 text-xs text-balance text-muted-foreground">
          {t("Demo: this is a sample. The installed app asks your phone.")}
        </p>
      )}
      <button onClick={onUsePin} disabled={done} className="btn-quiet mt-6 disabled:opacity-50">
        {other}
      </button>
      {state === "failed" && (
        <button onClick={() => setState("waiting")} className="btn-form mt-3">
          {t("Try again")}
        </button>
      )}
    </div>
  );
}
