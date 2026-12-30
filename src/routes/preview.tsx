import { createFileRoute, useRouter } from "@tanstack/react-router";
import { toastUndo } from "@/lib/undo";
import { sampleUser } from "@/lib/mock-data";
import { resetAccount, useOwner } from "@/lib/account";
import { BackTitle, Choices, Section } from "@/components/kit";
import { t } from "@/lib/i18n";
import { useBackButton } from "@/lib/native";
import { setPreview, usePreview } from "@/lib/preview";
import { lock, openSession } from "@/lib/user";

export const Route = createFileRoute("/preview")({
  head: () => ({ meta: [{ title: "Demo tools — Wared" }] }),
  component: PreviewPage,
});

const connections = [
  { label: "Normal", value: "normal" },
  { label: "Slow", value: "slow" },
  { label: "No internet", value: "offline" },
] as const;

const codes = [
  { label: "Works", value: "works" },
  { label: "Expired", value: "expired" },
] as const;

/** For designers: shows the states that are hard to reach by using the app. */
function PreviewPage() {
  const { connection, code } = usePreview();
  const router = useRouter();
  const owner = useOwner();
  const back = () => void router.navigate({ to: "/settings" });
  useBackButton(back, true, { web: false });

  return (
    <div className="space-y-5">
      <BackTitle title={t("Demo tools")} onBack={back} />
      <p className="text-sm text-muted-foreground">
        {t(
          "See screens that are hard to reach, like slow internet. Your choices stay until you change them.",
        )}
      </p>
      <Section title={t("Connection")}>
        <div className="mt-3">
          <Choices
            options={connections.map((o) => ({ ...o, label: t(o.label) }))}
            value={connection}
            onChange={(next) => setPreview({ connection: next })}
          />
        </div>
      </Section>
      <Section title={t("Email code")}>
        <div className="mt-3">
          <Choices
            options={codes.map((o) => ({ ...o, label: t(o.label) }))}
            value={code}
            onChange={(next) => setPreview({ code: next })}
          />
        </div>
      </Section>
      <button onClick={() => lock()} className="btn-quiet">
        {t("Lock the app")}
      </button>
      {owner.id === sampleUser.id && (
        <button
          onClick={() => toastUndo(t("The sample data is back"), resetAccount())}
          className="btn-quiet"
        >
          {t("Reset the demo")}
        </button>
      )}
      <button
        onClick={() => {
          void router.navigate({ to: "/" });
          openSession(null);
        }}
        className="btn-quiet"
      >
        {t("Go to the welcome screen")}
      </button>
    </div>
  );
}
