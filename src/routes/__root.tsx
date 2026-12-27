import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { t, useLang } from "@/lib/i18n";
import { AppShell } from "@/components/app-shell";

function NotFoundComponent() {
  return (
    <div className="flex h-full items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-xl font-semibold text-foreground">{t("This screen isn't here")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("The link may be old. You can start again from Home.")}
        </p>
        <div className="mt-6">
          <Link to="/" className="btn-form">
            {t("Go to Home")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-xl font-semibold text-foreground">{t("This screen didn't open")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Something went wrong. Try again, or go back to Home.")}
        </p>
        <div className="mt-6 space-y-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-form"
          >
            {t("Try again")}
          </button>
          <a href={import.meta.env.BASE_URL} className="btn-form-quiet">
            {t("Go to Home")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Wared" },
      {
        name: "description",
        content: "Wared is a business banking app for your balance, cards and transfers.",
      },
      { property: "og:title", content: "Wared" },
      {
        property: "og:description",
        content: "Track balances, manage cards and send money instantly with Wared.",
      },
      { name: "theme-color", content: "#f7f7f8" },
      { name: "apple-mobile-web-app-title", content: "Wared" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: `${import.meta.env.BASE_URL}icon.svg`, type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: `${import.meta.env.BASE_URL}apple-touch-icon.png` },
      { rel: "manifest", href: `${import.meta.env.BASE_URL}manifest.webmanifest` },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const lang = useLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AppShell>
        <Outlet />
      </AppShell>
    </QueryClientProvider>
  );
}
