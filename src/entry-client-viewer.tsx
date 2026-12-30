import { StrictMode, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { useLang } from "./lib/i18n";
import { getRouter } from "./router";
import { Route } from "./routes/__root";
import "./styles.css";

// The viewer shows the app inside a frame. Everything here only makes up for what a frame can't do.
// The screens themselves are the same code as the public link.

type Downloads = { save: (file: { filename: string; data: Blob }) => Promise<unknown> };
type Viewer = { use: (name: "downloads") => Promise<Downloads | null> };
const viewer = (window as { claude?: Viewer }).claude;

// A frame can't save files by itself, so they go through the viewer.
const files = new Map<string, Blob>();
const createUrl = URL.createObjectURL.bind(URL);
URL.createObjectURL = (source: Blob | MediaSource) => {
  const url = createUrl(source);
  if (source instanceof Blob) files.set(url, source);
  return url;
};
const revokeUrl = URL.revokeObjectURL.bind(URL);
URL.revokeObjectURL = (url) => {
  files.delete(url);
  revokeUrl(url);
};
const click = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function () {
  const data = files.get(this.href);
  if (!this.download || !data || !viewer) return click.call(this);
  const filename = this.download;
  void viewer
    .use("downloads")
    .then((downloads) => downloads?.save({ filename, data }))
    .catch(() => {});
};

// The share sheet is blocked in a frame. Without it, the app copies the text or saves the file.
for (const name of ["share", "canShare"]) {
  Object.defineProperty(navigator, name, { value: undefined, configurable: true });
}

// The frame has its own <html>, so the app sets the language on it instead of drawing a new one.
function FrameShell({ children }: { children: ReactNode }) {
  const lang = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.body.removeAttribute("data-starting");
  }, [lang]);
  return <>{children}</>;
}
Object.assign(Route.options, { shellComponent: FrameShell });

// The frame's address can't change. The open screen is remembered here, so a refresh keeps it.
const SCREEN_KEY = "wared-screen";
const lastScreen = () => {
  try {
    return sessionStorage.getItem(SCREEN_KEY) ?? "/";
  } catch {
    return "/";
  }
};
const history = createMemoryHistory({ initialEntries: [lastScreen()] });
history.subscribe(({ location }) => {
  try {
    sessionStorage.setItem(SCREEN_KEY, location.href);
  } catch {
    // Not remembered. The next refresh opens Home.
  }
});

const router = getRouter();
router.update({ ...router.options, basepath: "/", history });

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
