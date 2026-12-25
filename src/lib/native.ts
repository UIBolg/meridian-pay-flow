import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { useEffect, useRef } from "react";

/** True inside the installed Android or iPhone app, false in a browser. */
export const isNative = Capacitor.isNativePlatform();

export function tapFeedback() {
  if (isNative) void Haptics.impact({ style: ImpactStyle.Light });
}

export function successFeedback() {
  if (isNative) void Haptics.notification({ type: NotificationType.Success });
}

const handlers: (() => void)[] = [];

/** Android's back button. The screen that mounted last answers first. */
export function useBackButton(onBack: () => void, active: boolean) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    if (!active) return;
    const handler = () => latest.current();
    handlers.push(handler);
    return () => {
      handlers.splice(handlers.indexOf(handler), 1);
    };
  }, [active]);
}

/** Call once. Runs the current screen's back action, or `fallback` when it has none. */
export function listenForBack(fallback: () => void) {
  if (!isNative) return () => {};
  const listener = App.addListener("backButton", () => (handlers.at(-1) ?? fallback)());
  return () => void listener.then((l) => l.remove());
}

export const leaveApp = () => void App.minimizeApp();
