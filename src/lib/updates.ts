import { isNative } from "@/lib/native";

const TRIED_KEY = "wared-update";
const scriptIn = (html: string) => /assets\/index[^"]*\.js/.exec(html)?.[0];

/** Loads the newest version from the server when it differs from the one that is running. */
async function update() {
  // The file this code runs from. React replaces the page, so its script tag is gone by now.
  const running = scriptIn(import.meta.url);
  if (!running) return;
  try {
    // "reload" also replaces the saved copy of the page, so the restart below uses the new one.
    const page = await fetch(location.href, { cache: "reload" });
    const newest = scriptIn(await page.text());
    if (!newest || newest === running || sessionStorage.getItem(TRIED_KEY) === newest) return;
    // Never interrupt a transfer or something being typed. The next time the app opens will do.
    // The email on the login screen doesn't count, because it is filled in from the last time.
    if (document.querySelector("main [data-focus-flow]")) return;
    if (
      [...document.querySelectorAll("input")].some((input) => input.value && input.type !== "email")
    )
      return;
    sessionStorage.setItem(TRIED_KEY, newest);
    location.reload();
  } catch {
    // Offline. The app keeps running as it is.
  }
}

/** For the web app on a home screen, which phones can keep open for days. Call once. */
export function keepUpToDate() {
  if (isNative || !import.meta.env.PROD) return;
  void update();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void update();
  });
}
