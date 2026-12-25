import { useEffect, useRef, useState } from "react";
import { BackTitle, Keypad } from "@/components/kit";
import { useBackButton } from "@/lib/native";
import { cn } from "@/lib/utils";

const LENGTH = 4;

/** Asks for the PIN before anything sensitive. The demo accepts any four digits. */
export function PinCheck({
  detail,
  onPass,
  onBack,
}: {
  detail: string;
  onPass: () => void;
  onBack: () => void;
}) {
  const [pin, setPin] = useState("");
  const passed = useRef(false);
  useBackButton(onBack, true);

  const press = (key: string) => {
    if (passed.current) return;
    const next = key === "back" ? pin.slice(0, -1) : pin + key;
    setPin(next);
    if (next.length === LENGTH) {
      passed.current = true;
      // Long enough to see the last dot fill in.
      setTimeout(onPass, 180);
    }
  };

  const onKey = useRef(press);
  useEffect(() => {
    onKey.current = press;
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) onKey.current(e.key);
      else if (e.key === "Backspace") onKey.current("back");
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  return (
    <div data-focus-flow>
      <BackTitle title="Enter your PIN" onBack={onBack} />
      <p className="mt-8 text-center text-sm text-muted-foreground">{detail}</p>
      <div
        role="img"
        aria-label={`${pin.length} of ${LENGTH} digits entered`}
        className="my-10 flex justify-center gap-5"
      >
        {Array.from({ length: LENGTH }, (_, i) => (
          <span
            key={i}
            className={cn("size-4 rounded-full", i < pin.length ? "bg-accent" : "bg-border")}
          />
        ))}
      </div>
      <Keypad onKey={press} dot={false} />
      <p className="mt-6 text-center text-xs text-muted-foreground">
        This is a demo, so any 4 digits work.
      </p>
    </div>
  );
}
