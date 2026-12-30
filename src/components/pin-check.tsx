import { useEffect, useRef, useState, type ReactNode } from "react";
import { BackTitle, Keypad, Sheet, StepTitle } from "@/components/kit";
import { isPin, setPin, useAccount } from "@/lib/account";
import { t } from "@/lib/i18n";
import { useBackButton } from "@/lib/native";
import { cn } from "@/lib/utils";

const LENGTH = 4;
const TRIES = 3;
const WAIT_SECONDS = 30;

/** Kept outside the component, so leaving the screen doesn't clear the wrong tries. */
const guard = { wrong: 0, lockedUntil: 0 };

function PinPad({
  title,
  step,
  detail,
  about,
  problem,
  locked = false,
  onFull,
  onBack,
}: {
  title: string;
  /** For a new PIN, which is typed twice. Starts at 0. */
  step?: number;
  detail?: string | undefined;
  /** What the PIN is for, like the money about to be sent. */
  about?: ReactNode;
  problem?: string;
  locked?: boolean;
  onFull: (pin: string) => void | Promise<void>;
  onBack: () => void;
}) {
  const [pin, setDigits] = useState("");
  const checking = useRef(false);
  const screen = useRef<HTMLDivElement>(null);
  useBackButton(onBack, true);

  const press = (key: string) => {
    if (checking.current || locked) return;
    const next = key === "back" ? pin.slice(0, -1) : pin + key;
    setDigits(next);
    if (next.length === LENGTH) {
      checking.current = true;
      // Long enough to see the last dot fill in.
      setTimeout(async () => {
        try {
          await onFull(next);
        } finally {
          checking.current = false;
          setDigits("");
        }
      }, 180);
    }
  };

  const latest = useRef(press);
  useEffect(() => {
    latest.current = press;
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => {
      // Hidden behind the lock screen, which has its own PIN.
      if (!screen.current?.offsetParent) return;
      if (/^\d$/.test(e.key)) latest.current(e.key);
      else if (e.key === "Backspace") latest.current("back");
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  return (
    <div ref={screen} data-focus-flow className="flow">
      {step === undefined ? (
        <BackTitle title={title} onBack={onBack} />
      ) : (
        <StepTitle title={title} step={step} all={2} onBack={onBack} />
      )}
      {about && <div className="mt-4">{about}</div>}
      <div className="my-auto py-4 text-center tiny:py-1">
        {detail && <p className="text-sm text-balance text-muted-foreground">{detail}</p>}
        <div
          role="img"
          aria-label={t("{n} of {all} digits entered", { n: pin.length, all: LENGTH })}
          dir="ltr"
          className={cn("flex justify-center gap-3", detail && "mt-6")}
        >
          {Array.from({ length: LENGTH }, (_, i) => (
            <span
              key={i}
              className={cn(
                "grid size-14 place-items-center rounded-xl bg-card shadow-card transition-shadow duration-150",
                locked
                  ? "opacity-60"
                  : problem && !pin
                    ? "ring-2 ring-destructive"
                    : i === pin.length && "ring-2 ring-accent",
              )}
            >
              {i < pin.length && <span className="size-3.5 rounded-full bg-accent" />}
            </span>
          ))}
        </div>
        <p role="alert" className="mt-4 min-h-5 text-sm font-semibold text-destructive">
          {problem}
        </p>
      </div>
      <Sheet>
        <div className={cn(locked && "pointer-events-none opacity-40")} inert={locked}>
          <Keypad onKey={press} dot={false} />
        </div>
      </Sheet>
    </div>
  );
}

/** Pick a new PIN by typing it twice. */
export function PinCreate({
  about,
  onDone,
  onBack,
}: {
  about?: ReactNode;
  onDone: () => void;
  onBack: () => void;
}) {
  const [first, setFirst] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);

  return (
    <PinPad
      key={first ? "again" : "first"}
      title={first ? t("Type it again") : t("Create a PIN")}
      step={first ? 1 : 0}
      about={about}
      detail={
        first
          ? t("Type the same 4 digits")
          : t("It's your backup for Face ID or fingerprint. Don't use the PIN of a real card.")
      }
      problem={mismatch ? t("The two PINs were different. Start again.") : ""}
      onBack={first ? () => setFirst(null) : onBack}
      onFull={async (pin) => {
        if (!first) {
          setMismatch(false);
          setFirst(pin);
        } else if (pin === first) {
          await setPin(pin);
          onDone();
        } else {
          setMismatch(true);
          setFirst(null);
        }
      }}
    />
  );
}

/** Asks for the PIN before anything sensitive. The first time, the person creates one. */
export function PinCheck({
  detail,
  about,
  onPass,
  onBack,
}: {
  detail?: string;
  about?: ReactNode;
  onPass: () => void;
  onBack: () => void;
}) {
  const { pin } = useAccount();
  // Read once, so creating a PIN doesn't then ask for it.
  const [hasPin] = useState(pin !== null);
  const [problem, setProblem] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const seconds = Math.ceil((guard.lockedUntil - now) / 1000);
  const locked = seconds > 0;

  useEffect(() => {
    if (!locked) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [locked]);

  if (!hasPin) return <PinCreate about={about} onDone={onPass} onBack={onBack} />;

  return (
    <PinPad
      title={t("Enter your PIN")}
      detail={detail}
      about={about}
      locked={locked}
      problem={locked ? t("Too many tries. Wait {n} seconds.", { n: seconds }) : problem}
      onBack={onBack}
      onFull={async (typed) => {
        if (await isPin(typed)) {
          guard.wrong = 0;
          onPass();
          return;
        }
        guard.wrong += 1;
        setProblem(t("Wrong PIN. Try again."));
        if (guard.wrong >= TRIES) {
          guard.wrong = 0;
          guard.lockedUntil = Date.now() + WAIT_SECONDS * 1000;
          setProblem("");
          setNow(Date.now());
        }
      }}
    />
  );
}
