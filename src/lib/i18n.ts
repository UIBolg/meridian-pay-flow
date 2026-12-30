import { useSyncExternalStore } from "react";
import { arabic } from "@/lib/arabic";

export type Lang = "en" | "ar";

const STORAGE_KEY = "wared-language";

function load(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

let lang = load();
const listeners = new Set<() => void>();

export function setLang(next: Lang) {
  lang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // The choice lasts until the app is closed.
  }
  listeners.forEach((notify) => notify());
}

/** The app shell remounts every screen when this changes, so screens can call `t` directly. */
export function useLang() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => lang,
    () => "en" as const,
  );
}

/** Text in the current language. The English text is the key; names people type stay as they are. */
export function t(text: string, values: Record<string, string | number> = {}) {
  const phrase = lang === "ar" ? (arabic[text] ?? text) : text;
  return phrase.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

const LRM = "\u200e";
const digits = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

export const isArabic = () => lang === "ar";
export const currency = () => (lang === "ar" ? "د.أ" : "JD");
export const amountOnly = (n: number) => digits.format(Math.abs(n));

/** Jordanian dinars have three decimals. */
export function money(n: number, { sign = false } = {}) {
  const mark = sign ? (n < 0 ? "−" : "+") : "";
  // The marks keep the sign on the left of the number inside right-to-left text.
  return lang === "ar"
    ? `${LRM}${mark}${amountOnly(n)}${LRM}\u00a0${currency()}`
    : `${mark}${currency()}\u00a0${amountOnly(n)}`;
}

const locale = () => (lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB");
export const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale(), options).format(date);

/** A day saved as "2026-12-25", in the phone's own time zone. Counts from today unless told otherwise. */
export function dayKey(offset = 0, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}

export function dayLabel(day: string) {
  if (day === dayKey()) return t("Today");
  if (day === dayKey(-1)) return t("Yesterday");
  return formatDate(new Date(`${day}T12:00`), { day: "numeric", month: "short" });
}

export function greeting(name: string) {
  const hour = new Date().getHours();
  const text =
    hour < 12
      ? "Good morning, {name}"
      : hour < 18
        ? "Good afternoon, {name}"
        : "Good evening, {name}";
  return t(text, { name: t(name) });
}

/** Arabic keyboards can type ٠١٢٣ and ٫, so number fields turn them into 0123 and a dot. */
export const westernDigits = (text: string) =>
  text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[٫,]/g, ".");
