import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { CopyIcon, ShareIcon } from "@/components/icons";
import { BackTitle, BottomBar, Panel } from "@/components/kit";
import { markDetailsSeen, useOwner } from "@/lib/account";
import { t } from "@/lib/i18n";
import { useBackButton } from "@/lib/native";
import { copyText, shareDetails } from "@/lib/share";
import { BANK, businessOf, ibanOf, spaced } from "@/lib/user";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "Account details — Wared" }] }),
  component: AccountPage,
});

/** What a client needs to pay: the CliQ name first, then the account for a bank transfer. */
function AccountPage() {
  const owner = useOwner();
  const router = useRouter();
  const iban = ibanOf(owner);
  const back = () =>
    router.history.canGoBack()
      ? router.history.back({ ignoreBlocker: true })
      : void router.navigate({ to: "/" });
  useBackButton(back, true, { web: false });
  useEffect(markDetailsSeen, []);

  return (
    <div data-focus-flow className="flow">
      <BackTitle title={t("Account details")} onBack={back} />
      <Panel className="mt-4 py-7 text-center">
        <p className="text-sm text-primary-muted">{t("Your CliQ name")}</p>
        <p dir="ltr" className="mt-1 text-2xl font-bold break-all select-text">
          {owner.cliqName}
        </p>
        <p className="mt-1 text-sm text-balance text-primary-muted">
          {t("Clients type it in their bank app to pay you")}
        </p>
        <button
          onClick={() => void copyText(owner.cliqName, t("CliQ name copied"))}
          className="press mx-auto mt-5 flex h-11 items-center gap-2 rounded-full bg-primary-soft px-5 text-sm font-bold"
        >
          <CopyIcon /> {t("Copy CliQ name")}
        </button>
      </Panel>

      <section className="mt-3 rounded-2xl bg-card px-5 pt-5 pb-2 shadow-card">
        <h2 className="text-base font-bold">{t("For a bank transfer")}</h2>
        <dl className="mt-2 divide-y divide-border">
          <Copyable
            label={t("Account name")}
            value={businessOf(owner)}
            copy={t("Copy account name")}
            copied={t("Account name copied")}
          />
          <Copyable
            ltr
            label={t("IBAN")}
            value={spaced(iban)}
            toCopy={iban}
            copy={t("Copy IBAN")}
            copied={t("IBAN copied")}
          />
          <div className="py-3">
            <dt className="text-sm text-muted-foreground">{t("Bank")}</dt>
            <dd className="mt-0.5 text-base font-semibold">{t(BANK)}</dd>
          </div>
        </dl>
      </section>

      <p className="mt-3 text-center text-xs text-balance text-muted-foreground">
        {t("Demo: this account isn't real. Please don't send money to it.")}
      </p>
      <BottomBar>
        <button onClick={() => void shareDetails(owner)} className="btn-form">
          <ShareIcon /> {t("Share account details")}
        </button>
      </BottomBar>
    </div>
  );
}

function Copyable({
  label,
  value,
  toCopy = value,
  copy,
  copied,
  ltr,
}: {
  label: string;
  value: string;
  /** Without the spaces that only help to read it. */
  toCopy?: string;
  copy: string;
  copied: string;
  ltr?: boolean;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 min-w-0 text-base font-semibold text-balance break-words tabular-nums select-text">
        <bdi dir={ltr ? "ltr" : "auto"}>{value}</bdi>
      </dd>
      <dd className="col-start-2 row-span-2 row-start-1 -me-2">
        <button
          aria-label={copy}
          onClick={() => void copyText(toCopy, copied)}
          className="press grid size-11 place-items-center rounded-full text-accent"
        >
          <CopyIcon />
        </button>
      </dd>
    </div>
  );
}
