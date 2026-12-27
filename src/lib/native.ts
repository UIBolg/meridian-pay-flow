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
