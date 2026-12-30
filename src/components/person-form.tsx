import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BottomBar,
  BackTitle,
  Choices,
  DetailRow,
  Details,
  Field,
  Initials,
  Panel,
  SelectField,
  StepTitle,
} from "@/components/kit";
import { PurposeChips } from "@/components/purpose-chips";
import { accountOf, CLIQ, removePerson, savePerson, useAccount } from "@/lib/account";
import {
  cleanEmail,
  cliqNameError,
  emailError,
  phoneError,
  toCliqName,
  toPhone,
  useAsyncForm,
} from "@/lib/form";
import { banks, type Person } from "@/lib/mock-data";
import { t, westernDigits } from "@/lib/i18n";
import { useBackButton } from "@/lib/native";

const OTHER_BANK = "other";
const titles = ["Add a contact", "Their account", "Check the details"];

/** An account number, or a Jordanian IBAN. */
const accountError = (number: string) =>
  /[A-Z]/.test(number)
    ? !/^JO\d{2}[A-Z]{4}\d{22}$/.test(number) &&
      t("Check the IBAN. It starts with JO and has 30 characters")
    : number.length < 8 && t("Enter at least 8 digits");

/**
 * Add a person in three short steps, or edit and delete the given one on a single screen. A client
 * pays you, so the first step is enough for them. Their account is asked for when you pay them.
 */
export function PersonForm({
  person,
  suggestedName = "",
  client = false,
  toPay = false,
  onBack,
  onSaved,
}: {
  person?: Person | undefined;
  suggestedName?: string;
  /** Only for invoices: no account needed. */
  client?: boolean;
  /** About to get money, so the account can't stay empty. */
  toPay?: boolean;
  onBack: () => void;
  onSaved: (person: Person) => void;
}) {
  const { people } = useAccount();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState(person?.kind ?? "person");
  const [name, setName] = useState(person ? t(person.name) : suggestedName);
  const [phone, setPhone] = useState(person?.phone ?? "");
  const [email, setEmail] = useState(person?.email ?? "");
  const [purpose, setPurpose] = useState(person?.purpose ?? null);
  const [way, setWay] = useState<"bank" | "cliq">(person?.bank === CLIQ ? "cliq" : "bank");
  const known = !person?.bank || person.bank === CLIQ || banks.includes(person.bank);
  const [bank, setBank] = useState(
    !person?.bank || person.bank === CLIQ ? "" : known ? person.bank : OTHER_BANK,
  );
  const [otherBank, setOtherBank] = useState(person && !known ? t(person.bank) : "");
  const [number, setNumber] = useState("");
  const [cliqName, setCliqName] = useState(person?.bank === CLIQ ? person.last4 : "");
  const { form, tried, startOver, ready } = useAsyncForm();

  const back = () => {
    startOver();
    if (step === 0) onBack();
    else setStep(step - 1);
  };
  useBackButton(back, true);

  useEffect(() => {
    document.getElementById("app-scroll")?.scrollTo(0, 0);
  }, [step]);

  const cliq = way === "cliq";
  // Only the last four digits are kept, so an empty number while editing means "no change".
  const oldNumber = person && person.bank !== CLIQ ? person.last4 : "";
  const noAccount =
    client || (!!person && !person.bank && !toPay && !(cliq ? cliqName : bank || number));
  const account = noAccount
    ? { bank: "", last4: "" }
    : cliq
      ? { bank: CLIQ, last4: cliqName }
      : {
          bank: bank === OTHER_BANK ? otherBank.trim() : bank,
          last4: number ? number.slice(-4) : oldNumber,
        };
  const twin = people.find(
    (p) =>
      !!p.bank &&
      p.id !== person?.id &&
      p.last4 === account.last4 &&
      t(p.bank).toLowerCase() === t(account.bank).toLowerCase(),
  );
  const taken = twin && t("{name} already uses this account", { name: t(twin.name) });
  const errors = {
    name:
      (!name.trim() && t("Enter a name")) ||
      (client &&
        people.some((p) => t(p.name).toLowerCase() === name.trim().toLowerCase()) &&
        t("This client is already in your contacts")),
    phone: !!phone && phoneError(phone),
    email: !!email.trim() && emailError(cleanEmail(email)),
    bank: !cliq && !bank && t("Choose a bank"),
    otherBank: !cliq && bank === OTHER_BANK && !otherBank.trim() && t("Enter a bank"),
    number: !cliq && (((number || !oldNumber) && accountError(number)) || taken || false),
    cliqName: cliq && (cliqNameError(cliqName) || taken || false),
  };
  const who = [errors.name, errors.phone, errors.email];
  const where = noAccount ? [] : [errors.bank, errors.otherBank, errors.number, errors.cliqName];

  const submit = () => {
    if (!ready(person ? [...who, ...where] : ([who, where, []][step] ?? []))) return;
    if (!person && !client && step < 2) {
      startOver();
      setStep(step + 1);
      return;
    }
    onSaved(
      savePerson(
        {
          // Text that was not edited keeps its original, so it still follows the language.
          name: person && name.trim() === t(person.name) ? person.name : name.trim(),
          ...account,
          kind,
          phone: phone || undefined,
          email: cleanEmail(email) || undefined,
          purpose: purpose ?? undefined,
        },
        person?.id,
      ),
    );
  };

  const isBusiness = kind === "business";
  const whoFields = (
    <>
      <Choices
        options={[
          { label: t("Personal"), value: "person" },
          { label: t("Business"), value: "business" },
        ]}
        value={kind}
        onChange={setKind}
      />
      <Field
        label={t(isBusiness ? "Business name" : "Full name")}
        autoComplete="off"
        autoCapitalize="words"
        maxLength={60}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={tried && errors.name}
      />
      <Field
        label={t("Mobile number (optional)")}
        type="tel"
        inputMode="numeric"
        autoComplete="off"
        dir="ltr"
        placeholder="07XXXXXXXX"
        value={phone}
        onChange={(e) => setPhone(toPhone(e.target.value))}
        error={tried && errors.phone}
      />
      <Field
        label={t("Email (optional)")}
        type="email"
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        dir="ltr"
        maxLength={100}
        placeholder="name@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={tried && errors.email}
      />
    </>
  );

  const accountFields = (
    <>
      <Choices
        options={[
          { label: t("Bank account"), value: "bank" },
          { label: t("CliQ"), value: "cliq" },
        ]}
        value={way}
        onChange={(next) => {
          setWay(next);
          startOver();
        }}
      />
      {cliq ? (
        <Field
          key="cliq"
          label={t("CliQ name or mobile number")}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          dir="ltr"
          hint={t("The money arrives right away")}
          value={cliqName}
          onChange={(e) => setCliqName(toCliqName(e.target.value))}
          error={tried && errors.cliqName}
        />
      ) : (
        <>
          <SelectField
            label={t("Bank")}
            placeholder={t("Choose a bank")}
            options={[
              ...banks.map((b) => ({ label: t(b), value: b })),
              { label: t("Another bank"), value: OTHER_BANK },
            ]}
            value={bank}
            onChange={(e) => setBank(e.target.value)}
            error={tried && errors.bank}
          />
          {bank === OTHER_BANK && (
            <Field
              label={t("Bank name")}
              autoComplete="off"
              autoCapitalize="words"
              maxLength={40}
              value={otherBank}
              onChange={(e) => setOtherBank(e.target.value)}
              error={tried && errors.otherBank}
            />
          )}
          <Field
            label={t("Account number or IBAN")}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            dir="ltr"
            maxLength={40}
            placeholder={oldNumber && `•••• ${oldNumber}`}
            hint={t("Only the last 4 digits are kept")}
            value={number}
            onChange={(e) =>
              setNumber(
                westernDigits(e.target.value)
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, "")
                  .slice(0, 30),
              )
            }
            error={tried && errors.number}
          />
        </>
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t("Usually for (optional)")}</legend>
        <PurposeChips value={purpose} onChange={setPurpose} />
      </fieldset>
    </>
  );

  return (
    <form
      ref={form}
      data-focus-flow
      className="flow"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {person ? (
        <BackTitle title={t(toPay ? "Their account" : "Edit contact")} onBack={back} />
      ) : client ? (
        <BackTitle title={t("New client")} onBack={back} />
      ) : (
        <StepTitle title={t(titles[step]!)} step={step} all={titles.length} onBack={back} />
      )}

      {person ? (
        <div className="mt-5 space-y-5">
          {toPay ? (
            <p className="text-sm text-muted-foreground">
              {t("Where should the money for {name} go?", { name: t(person.name) })}
            </p>
          ) : (
            <>
              {whoFields}
              <h2 className="pt-3 text-base font-bold">{t("Their account")}</h2>
            </>
          )}
          {accountFields}
        </div>
      ) : step < 2 ? (
        <div key={step} className="mt-5 space-y-5">
          {step === 0 ? whoFields : accountFields}
          {client && (
            <p className="text-sm text-muted-foreground">
              {t("You don't need their bank account. They pay you.")}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-5">
          <Panel className="flex items-center gap-4">
            <Initials name={name} className="size-16 text-xl" />
            <div className="min-w-0">
              <p className="text-xl font-bold break-words">{name.trim()}</p>
              <p className="mt-1 text-sm break-words text-primary-muted">{accountOf(account)}</p>
            </div>
          </Panel>
          <Details>
            <DetailRow label={t("Type")}>{t(isBusiness ? "Business" : "Personal")}</DetailRow>
            {phone && (
              <DetailRow label={t("Mobile number")}>
                <span dir="ltr">{phone}</span>
              </DetailRow>
            )}
            {email.trim() && <DetailRow label={t("Email")}>{cleanEmail(email)}</DetailRow>}
            {purpose && <DetailRow label={t("Usually for")}>{t(purpose)}</DetailRow>}
          </Details>
          <p className="mt-4 px-5 text-center text-sm text-balance text-muted-foreground">
            {t(
              "Check the name and the account. Money sent to the wrong account is hard to get back.",
            )}
          </p>
        </div>
      )}

      {person && !toPay && (
        <button
          type="button"
          onClick={() => {
            const undo = removePerson(person.id);
            toast(t("{name} deleted", { name: t(person.name) }), {
              action: { label: t("Undo"), onClick: undo },
            });
            onBack();
          }}
          className="press mt-5 h-12 w-full rounded-xl text-sm font-bold text-destructive"
        >
          {t("Delete contact")}
        </button>
      )}
      <BottomBar>
        <button type="submit" className="btn-form">
          {t(
            person ? "Save changes" : client ? "Add client" : step < 2 ? "Continue" : "Add contact",
          )}
        </button>
      </BottomBar>
    </form>
  );
}
