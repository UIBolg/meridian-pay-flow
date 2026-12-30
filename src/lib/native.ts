import {
  BiometricAuth,
  BiometryError,
  BiometryErrorType,
} from "@aparajita/capacitor-biometric-auth";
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

/** iPhones and computers show Face ID, Android phones a fingerprint. */
export const usesFace =
  Capacitor.getPlatform() !== "android" &&
  !(typeof navigator !== "undefined" && /android/i.test(navigator.userAgent));

/**
 * In the installed app, the phone checks its owner by face, fingerprint or its own passcode.
 * "none" means that the phone has none of these set up.
 */
export async function checkOwner(reason: string, cancel: string): Promise<"yes" | "no" | "none"> {
  try {
    await BiometricAuth.authenticate({
      reason,
      cancelTitle: cancel,
      androidTitle: reason,
      allowDeviceCredential: true,
    });
    return "yes";
  } catch (error) {
    const code = error instanceof BiometryError ? error.code : BiometryErrorType.none;
    const stopped = [
      BiometryErrorType.userCancel,
      BiometryErrorType.appCancel,
      BiometryErrorType.systemCancel,
      BiometryErrorType.authenticationFailed,
    ];
    return stopped.includes(code) ? "no" : "none";
  }
}

type Handler = { run: () => void; web: boolean };
const handlers: Handler[] = [];

/**
 * Android's back button, and "back" in a browser. The screen that mounted last answers first.
 * `web: false` is for screens with their own address, where the browser goes back by itself.
 */
export function useBackButton(onBack: () => void, active: boolean, { web = true } = {}) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    if (!active) return;
    const handler = { run: () => latest.current(), web };
    handlers.push(handler);
    return () => {
      handlers.splice(handlers.indexOf(handler), 1);
    };
  }, [active, web]);
}

/**
 * Runs the open step's own back action. False when there is none, so the browser can go back.
 * Otherwise the router puts the browser back where it was, and the step answers right after that.
 */
export function goBackInScreen() {
  const last = handlers.at(-1);
  if (!last?.web) return false;
  window.addEventListener("popstate", last.run, { once: true });
  return true;
}

/** Call once. Runs the current screen's back action, or `fallback` when it has none. */
export function listenForBack(fallback: () => void) {
  if (!isNative) return () => {};
  const listener = App.addListener("backButton", () => (handlers.at(-1)?.run ?? fallback)());
  return () => void listener.then((l) => l.remove());
}

export const leaveApp = () => void App.minimizeApp();
