import { useEffect, useState, type FormEvent } from "react";
import { CardFace } from "@/components/card-face";
import { SubmitButton, SuccessPanel } from "@/components/form-parts";
import { CardIcon, ChevronIcon, GlobeIcon } from "@/components/icons";
import { BottomBar, DetailRow, Details, Field, StepTitle } from "@/components/kit";
import { addCard, cardKinds, useOwner, type Card, type CardKind } from "@/lib/account";
import { useAsyncForm } from "@/lib/form";
import { money, t, westernDigits } from "@/lib/i18n";
import { successFeedback, useBackButton } from "@/lib/native";
import { trip } from "@/lib/user";
import { cn } from "@/lib/utils";

const titles = ["Choose a card", "Card details", "Review"];
const quickLimits = [200, 500, 1000];

const options = [
  {
    kind: "plastic",
    icon: CardIcon,
    title: "Plastic card",
    detail: "For shops and ATMs. Arrives in 3 to 5 business days.",
  },
  {
    kind: "online",
    icon: GlobeIcon,
    title: "Online card",
    detail: "For websites and apps. Ready right away.",
  },
] as const;

/** Get a new card: pick the kind, name it and set its limit, then review. */
export function AddCard({
  onBack,
  onDone,
}: {
  onBack: () => void;
  onDone: (cardId: string) => void;
}) {
  const owner = useOwner();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<CardKind>("plastic");
  const [name, setName] = useState("");
  const [limit, setLimit] = useState("");
  const [address, setAddress] = useState("");
  const [added, setAdded] = useState<Card | null>(null);
  const { form, tried, busy, problem, clearProblem, startOver, ready, run } = useAsyncForm();
  const plastic = kind === "plastic";

  const goTo = (next: number) => {
    startOver();
    setStep(next);
  };
  const back = () => {
    if (busy) return;
    if (step === 0) onBack();
    else goTo(step - 1);
  };
  useBackButton(added ? () => onDone(added.id) : back, true);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step, added]);

  if (added)
    return (
      <div data-focus-flow className="flow">
        <SuccessPanel
          title={t(plastic ? "Your card is on its way" : "Your card is ready")}
          detail={t(
            plastic
              ? "It arrives in 3 to 5 business days. You can already use it online."
              : "You can use it online now, and freeze it any time.",
          )}
        />
        <Details>
          <DetailRow label={t("Card")}>{t(added.label)}</DetailRow>
          <DetailRow label={t("Card number")}>
            <span dir="ltr">•••• {added.last4}</span>
          </DetailRow>
          <DetailRow label={t("Monthly limit")}>{money(added.limit)}</DetailRow>
        </Details>
        <BottomBar>
          <button onClick={() => onDone(added.id)} className="btn-form">
            {t("Go to Cards")}
          </button>
        </BottomBar>
      </div>
    );

  const errors = {
    name: !name.trim() && t("Give the card a name"),
    limit: !(Number(limit) > 0) && t("Enter a limit above 0"),
    address: plastic && !address.trim() && t("Enter a delivery address"),
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (ready(Object.values(errors))) goTo(2);
      return;
    }
    if (step !== 2 || !ready([])) return;
    await run(async () => {
      const found = await trip();
      if (found) return found;
      setAdded(addCard(name.trim(), kind, Number(limit)));
      successFeedback();
      return null;
    });
  };

  const face = (
    <CardFace
      label={name.trim() || cardKinds[kind].name}
      network={cardKinds[kind].network}
      last4="••••"
      holder={owner.name}
      expiry="••/••"
    />
  );

  return (
    <form ref={form} data-focus-flow className="flow" noValidate onSubmit={(e) => void submit(e)}>
      <StepTitle title={t(titles[step]!)} step={step} all={titles.length} onBack={back} />

      {step === 0 && (
        <div className="mt-5 space-y-3">
          {options.map((option) => (
            <button
              key={option.kind}
              type="button"
              onClick={() => {
                setKind(option.kind);
                goTo(1);
              }}
              className="press flex w-full items-center gap-3 rounded-2xl bg-card p-5 text-start shadow-card"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                <option.icon />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{t(option.title)}</span>
                <span className="block text-xs text-muted-foreground">{t(option.detail)}</span>
              </span>
              <ChevronIcon className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}

      {step === 1 && (
        <div className="mt-5 space-y-5">
          {face}
          <Field
            label={t("Card name")}
            autoComplete="off"
            autoCapitalize="sentences"
            maxLength={24}
            placeholder={t("For example, Office supplies")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={tried && errors.name}
          />
          <div>
            <Field
              label={t("Monthly limit in dinars")}
              inputMode="numeric"
              autoComplete="off"
              maxLength={7}
              placeholder="0"
              value={limit}
              onChange={(e) => setLimit(westernDigits(e.target.value).replace(/\D/g, ""))}
              error={tried && errors.limit}
            />
            <div className="mt-3 grid grid-cols-3 gap-2">
              {quickLimits.map((v) => {
                const picked = Number(limit) === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-label={money(v)}
                    aria-pressed={picked}
                    onClick={() => setLimit(String(v))}
                    className={cn(
                      "press h-11 rounded-full text-sm font-bold tabular-nums",
                      picked ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent",
                    )}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
          {plastic && (
            <Field
              label={t("Delivery address")}
              autoComplete="street-address"
              // Follows the language it is typed in, so the building number stays in place.
              dir={address ? "auto" : undefined}
              maxLength={120}
              placeholder={t("Street, building, area, city")}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                clearProblem();
              }}
              error={tried && errors.address}
            />
          )}
        </div>
      )}

      {step === 2 && (
        <div className="mt-5">
          {face}
          <Details>
            <DetailRow label={t("Type")}>{t(cardKinds[kind].name)}</DetailRow>
            <DetailRow label={t("Monthly limit")}>{money(Number(limit))}</DetailRow>
            <DetailRow label={t("Arrives")}>
              {t(plastic ? "3 to 5 business days" : "Right away")}
            </DetailRow>
            {plastic && (
              <DetailRow label={t("Send it to")}>
                <bdi>{address.trim()}</bdi>
              </DetailRow>
            )}
            <DetailRow label={t("Fee")}>{t("No fee")}</DetailRow>
          </Details>
        </div>
      )}

      {step === 2 && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {t("Demo: this isn't a real card.")}
        </p>
      )}
      {step > 0 && (
        <BottomBar>
          <SubmitButton busy={busy} problem={problem}>
            {t(step === 1 ? "Continue" : plastic ? "Order card" : "Create card")}
          </SubmitButton>
        </BottomBar>
      )}
    </form>
  );
}
