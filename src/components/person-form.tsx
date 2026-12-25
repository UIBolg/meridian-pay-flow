import { useState } from "react";
import { toast } from "sonner";
import { BackTitle, ButtonArrow, Field } from "@/components/kit";
import { removePerson, savePerson, useAccount } from "@/lib/account";
import type { Person } from "@/lib/mock-data";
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
  const [name, setName] = useState(person?.name ?? suggestedName);
  const [bank, setBank] = useState(person?.bank ?? "");
  const [number, setNumber] = useState("");
  const [tried, setTried] = useState(false);
  useBackButton(onBack, true);

  // Only the last four digits are kept, so an empty number while editing means "no change".
  const last4 = number ? number.slice(-4) : (person?.last4 ?? "");
  const twin = people.find(
    (p) =>
      p.id !== person?.id &&
      p.last4 === last4 &&
      p.bank.toLowerCase() === bank.trim().toLowerCase(),
  );
  const errors = {
    name: !name.trim() && "Enter a name",
    bank: !bank.trim() && "Enter a bank",
    number:
      ((number || !person) && number.length < 8 && "Enter at least 8 digits") ||
      (twin && `${twin.name} already uses this account`),
  };

  const save = () => {
    setTried(true);
    if (errors.name || errors.bank || errors.number) return;
    onSaved(savePerson({ name: name.trim(), bank: bank.trim(), last4 }, person?.id));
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
      <BackTitle title={person ? "Edit person" : "Add a person"} onBack={onBack} />
      <div className="mt-5 space-y-5">
        <Field
          label="Full name"
          autoComplete="off"
          autoCapitalize="words"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={tried && errors.name}
        />
        <Field
          label="Bank"
          autoComplete="off"
          autoCapitalize="words"
          maxLength={40}
          value={bank}
          onChange={(e) => setBank(e.target.value)}
          error={tried && errors.bank}
        />
        <Field
          label="Account number"
          autoComplete="off"
          inputMode="numeric"
          maxLength={34}
          placeholder={person && `•••• ${person.last4}`}
          value={number}
          onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))}
          error={tried && errors.number}
        />
      </div>
      <button type="submit" className="btn-main group mt-7">
        {person ? "Save changes" : "Add person"}
        <ButtonArrow />
      </button>
      {person && (
        <button
          type="button"
          onClick={() => {
            const undo = removePerson(person.id);
            toast(`${person.name} deleted`, { action: { label: "Undo", onClick: undo } });
            onBack();
          }}
          className="press mt-2 h-12 w-full rounded-full text-sm font-bold text-destructive"
        >
          Delete person
        </button>
      )}
    </form>
  );
}
