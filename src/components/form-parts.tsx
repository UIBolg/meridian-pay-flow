import type { ReactNode } from "react";
import { CheckIcon, SpinnerIcon } from "@/components/icons";
import { CodeField, Panel, Title } from "@/components/kit";
import { formProblem } from "@/lib/form";
import { t } from "@/lib/i18n";
import type { Problem } from "@/lib/user";

/** The problem that isn't about one field, then the main button. */
export function SubmitButton({
  children,
  busy,
  problem,
}: {
  children: ReactNode;
  busy: boolean;
  problem: Problem | null;
}) {
  return (
    <>
      <p role="alert" className="mb-3 text-sm font-semibold text-destructive empty:hidden">
        {formProblem(problem)}
      </p>
      <button type="submit" aria-disabled={busy} className="btn-form">
        {busy && (
          <span role="status">
            <SpinnerIcon className="size-5 animate-spin motion-reduce:animate-none" />
            <span className="sr-only">{t("Loading")}</span>
          </span>
        )}
        {children}
      </button>
    </>
  );
}

/** Asks for the code, and shows it, because the demo can't send messages. */
export function CodeFields({
  detail,
  demoCode,
  ...field
}: {
  detail: string;
  demoCode: string | null;
  value: string;
  onChange: (code: string) => void;
  disabled: boolean;
  error: string | false;
}) {
  return (
    <>
      <p className="text-sm break-words text-muted-foreground">{detail}</p>
      <CodeField {...field} />
      {demoCode && (
        <div className="rounded-2xl bg-accent-soft px-5 py-4 text-sm">
          <p className="font-semibold">
            {t("Your code is")} <span dir="ltr">{demoCode}</span>
          </p>
          <p className="text-xs">{t("Demo: no message is sent, so the code is here.")}</p>
        </div>
      )}
    </>
  );
}

export function ResendButton({
  seconds,
  busy,
  onClick,
}: {
  seconds: number;
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={seconds > 0 || busy}
      onClick={onClick}
      className="press h-12 w-full rounded-full text-sm font-bold disabled:text-muted-foreground"
    >
      {seconds > 0 ? t("Send a new code in {n} s", { n: seconds }) : t("Send a new code")}
    </button>
  );
}

export function SuccessPanel({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  /** The key figure, between the title and the detail. */
  children?: ReactNode;
}) {
  return (
    <Panel className="py-10 text-center short:py-6">
      <span className="animate-pop mx-auto grid size-16 short:size-14 place-items-center rounded-full bg-success text-success-foreground">
        <CheckIcon className="size-8" />
      </span>
      <Title className="mt-5 text-xl short:mt-3">{title}</Title>
      {children}
      <p className="mt-2 text-sm text-balance break-words text-primary-muted">{detail}</p>
    </Panel>
  );
}
