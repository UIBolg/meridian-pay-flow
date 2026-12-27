import { useEffect, useRef, useState } from "react";
import { t, westernDigits } from "@/lib/i18n";
import type { Problem } from "@/lib/user";

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);
const isStrong = (text: string) => text.length >= 8 && /\p{L}/u.test(text) && /\p{N}/u.test(text);

/** CliQ names are short: English capitals and numbers. */
export const toCliqName = (text: string) =>
  westernDigits(text)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);

export const cliqNameError = (name: string) =>
  (!name && t("Enter a CliQ name")) ||
  (name.length < 3 && t("Use 3 to 10 English letters or numbers"));

/** Spaces are fine while typing. */
export const toPhone = (text: string) => westernDigits(text).replace(/\D/g, "").slice(0, 10);

export const phoneError = (phone: string) =>
  !/^07\d{8}$/.test(phone) && t("Enter 10 digits, starting with 07");

export const cleanEmail = (text: string) => text.trim().toLowerCase();

export const emailError = (email: string) =>
  (!email && t("Enter your email")) ||
  (!isEmail(email) && t("Check the email. It should look like name@example.com"));

export const newPasswordError = (password: string) =>
  (!password && t("Enter a password")) ||
  (!isStrong(password) && t("Use at least 8 characters, with letters and a number"));

export const codeError = (code: string, problem: Problem | null) =>
  (code.length < 6 && t("Enter all 6 digits")) ||
  (problem === "code-wrong" && t("That code isn't right. Check it and try again")) ||
  (problem === "code-old" && t("This code has expired. Tap “Send a new code”"));

/** Problems that belong to the whole form, not to one field. */
export const formProblem = (problem: Problem | null) =>
  (problem === "offline" && t("You're offline. Connect to the internet and try again.")) ||
  (problem === "failed" && t("Something went wrong. Try again."));

/** What every form that waits for an answer needs: loading, the problem found, and where to look. */
export function useAsyncForm() {
  const form = useRef<HTMLFormElement>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [misses, setMisses] = useState(0);

  // Takes the person to the first field that needs fixing.
  useEffect(() => {
    if (misses) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [misses]);

  return {
    form,
    tried,
    busy,
    problem,
    /** Typing clears the last problem. */
    clearProblem: () => setProblem(null),
    startOver: () => {
      setTried(false);
      setProblem(null);
    },
    /** Call on submit. False when a field still needs fixing. */
    ready: (errors: (string | false)[]) => {
      if (busy) return false;
      setTried(true);
      // The last answer's problem is cleared by trying again, so it doesn't count.
      if (problem || !errors.some(Boolean)) return true;
      setMisses((n) => n + 1);
      return false;
    },
    /** Runs the work with the button loading. True when it went well. */
    run: async (work: () => Promise<Problem | null>) => {
      setBusy(true);
      setProblem(null);
      const found = await work();
      setBusy(false);
      setProblem(found);
      if (found) {
        setTried(true);
        setMisses((n) => n + 1);
      }
      return !found;
    },
  };
}

export const RESEND_SECONDS = 30;

/** Counts down to 0, once a second. */
export function useCountdown() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  return [seconds, setSeconds] as const;
}
