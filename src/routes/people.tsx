import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PersonIcon, PlusIcon } from "@/components/icons";
import { BottomBar, BackTitle, EmptyState, PersonRow, SearchField } from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import { matches, useAccount } from "@/lib/account";
import { t } from "@/lib/i18n";
import type { Person } from "@/lib/mock-data";
import { useBackButton } from "@/lib/native";

export const Route = createFileRoute("/people")({
  head: () => ({ meta: [{ title: "Contacts — Wared" }] }),
  component: PeoplePage,
});

function PeoplePage() {
  const { people } = useAccount();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Person | "new" | null>(null);
  const back = () => void router.navigate({ to: "/settings" });
  useBackButton(back, !open, { web: false });

  if (open) {
    const person = open === "new" ? undefined : open;
    return (
      <PersonForm
        person={person}
        onBack={() => setOpen(null)}
        onSaved={(p) => {
          toast(t(person ? "{name} saved" : "{name} added", { name: t(p.name) }));
          setOpen(null);
        }}
      />
    );
  }

  if (people.length === 0)
    return (
      <div className="flow gap-4">
        <BackTitle title={t("Contacts")} onBack={back} />
        <EmptyState
          icon={<PersonIcon className="size-7" />}
          title={t("No contacts yet")}
          detail={t("Clients you invoice and people you pay will show here.")}
          action={t("Add a contact")}
          onAction={() => setOpen("new")}
        />
      </div>
    );

  const list = people
    .filter((p) => matches(query, [p.name, p.bank, p.last4]))
    .sort((a, b) => t(a.name).localeCompare(t(b.name)));

  return (
    <div data-focus-flow className="flow">
      <BackTitle title={t("Contacts")} onBack={back} />
      <div className="mt-4">
        <SearchField
          value={query}
          onChange={setQuery}
          label={t("Search contacts")}
          placeholder={t("Search name or bank")}
        />
      </div>
      <p className="mt-5 text-sm text-muted-foreground">
        {t("Tap a contact to edit or delete it.")}
      </p>
      <ul className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((p) => (
          <li key={p.id}>
            <PersonRow person={p} onClick={() => setOpen(p)} />
          </li>
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            {t("No one matches that search.")}
          </li>
        )}
      </ul>
      <BottomBar>
        <button onClick={() => setOpen("new")} className="btn-form">
          <PlusIcon /> {t("Add a contact")}
        </button>
      </BottomBar>
    </div>
  );
}
