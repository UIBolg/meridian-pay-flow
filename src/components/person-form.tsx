import { useState } from "react";
import { toast } from "sonner";
import { BackTitle, ButtonArrow, Field } from "@/components/kit";
import { removePerson, savePerson, useAccount } from "@/lib/account";
import type { Person } from "@/lib/mock-data";
import { t, westernDigits } from "@/lib/i18n";
import { useBackButton } from "@/lib/native";

/** Add a person, or edit and delete the given one. */
export function PersonForm({
  person,
  suggestedName = "",
  onBack,
  onSaved,
}: {
  person?: Person | undefined;
  suggestedName?: string;
  onBack: () => void;
  onSaved: (person: Person) => void;
}) {
  const { people } = useAccount();
  const [name, setName] = useState(person ? t(person.name) : suggestedName);
  const [bank, setBank] = useState(person ? t(person.bank) : "");
  const [number, setNumber] = useState("");
  const [tried, setTried] = useState(false);
  useBackButton(onBack, true);

  // Only the last four digits are kept, so an empty number while editing means "no change".
  const last4 = number ? number.slice(-4) : (person?.last4 ?? "");
  const twin = people.find(
    (p) =>
      p.id !== person?.id &&
      p.last4 === last4 &&
      t(p.bank).toLowerCase() === bank.trim().toLowerCase(),
  );
  const errors = {
    name: !name.trim() && t("Enter a name"),
    bank: !bank.trim() && t("Enter a bank"),
    number:
      ((number || !person) && number.length < 8 && t("Enter at least 8 digits")) ||
      (twin && t("{name} already uses this account", { name: t(twin.name) })),
  };

  const save = () => {
    setTried(true);
    if (errors.name || errors.bank || errors.number) return;
    onSaved(
      savePerson(
        {
          // Text that was not edited keeps its original, so it still follows the language.
          name: person && name.trim() === t(person.name) ? person.name : name.trim(),
          bank: people.find((p) => t(p.bank) === bank.trim())?.bank ?? bank.trim(),
          last4,
        },
        person?.id,
      ),
    );
  };

  return (
    <form
      data-focus-flow
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <BackTitle title={person ? t("Edit person") : t("Add a person")} onBack={onBack} />
      <div className="mt-5 space-y-5">
        <Field
          label={t("Full name")}
          autoComplete="off"
          autoCapitalize="words"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={tried && errors.name}
        />
        <Field
          label={t("Bank")}
          autoComplete="off"
          autoCapitalize="words"
          maxLength={40}
          value={bank}
          onChange={(e) => setBank(e.target.value)}
          error={tried && errors.bank}
        />
        <Field
          label={t("Account number")}
          autoComplete="off"
          dir="ltr"
          inputMode="numeric"
          maxLength={34}
          placeholder={person && `•••• ${person.last4}`}
          value={number}
          onChange={(e) => setNumber(westernDigits(e.target.value).replace(/\D/g, ""))}
          error={tried && errors.number}
        />
      </div>
      <button type="submit" className="btn-main group mt-7">
        {person ? t("Save changes") : t("Add person")}
        <ButtonArrow />
      </button>
      {person && (
        <button
          type="button"
          onClick={() => {
            const undo = removePerson(person.id);
            toast(t("{name} deleted", { name: t(person.name) }), {
              action: { label: t("Undo"), onClick: undo },
            });
            onBack();
          }}
          className="press mt-2 h-12 w-full rounded-full text-sm font-bold text-destructive"
        >
          {t("Delete person")}
        </button>
      )}
    </form>
  );
}
