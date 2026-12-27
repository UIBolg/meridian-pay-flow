import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PlusIcon } from "@/components/icons";
import { BottomBar, BackTitle, PersonRow, SearchField } from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import { matches, useAccount } from "@/lib/account";
import { t } from "@/lib/i18n";
import type { Person } from "@/lib/mock-data";
import { useBackButton } from "@/lib/native";

export const Route = createFileRoute("/people")({
  head: () => ({ meta: [{ title: "People — Wared" }] }),
  component: PeoplePage,
});

function PeoplePage() {
  const { people } = useAccount();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Person | "new" | null>(null);
  const back = () => void router.navigate({ to: "/transfer" });
  useBackButton(back, !open);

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

  const list = people
    .filter((p) => matches(query, [p.name, p.bank, p.last4]))
    .sort((a, b) => t(a.name).localeCompare(t(b.name)));

  return (
    <div data-focus-flow className="flow">
      <BackTitle title={t("People")} onBack={back} />
      <div className="mt-4">
        <SearchField
          value={query}
          onChange={setQuery}
          label={t("Search people")}
          placeholder={t("Search name or bank")}
        />
      </div>
      <p className="mt-5 text-sm text-muted-foreground">
        {t("Tap a person to edit or delete them.")}
      </p>
      <ul className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((p) => (
          <li key={p.id}>
            <PersonRow person={p} onClick={() => setOpen(p)} />
          </li>
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            {t(query.trim() ? "No one matches that search." : "No people yet. Tap Add to start.")}
          </li>
        )}
      </ul>
      <BottomBar>
        <button onClick={() => setOpen("new")} className="btn-form">
          <PlusIcon /> {t("Add a person")}
        </button>
      </BottomBar>
    </div>
  );
}
