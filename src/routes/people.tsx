import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronIcon, PlusIcon } from "@/components/icons";
import { BackTitle, Initials, SearchField } from "@/components/kit";
import { PersonForm } from "@/components/person-form";
import { useAccount } from "@/lib/account";
import { accountOf, type Person } from "@/lib/mock-data";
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
          toast(person ? `${p.name} saved` : `${p.name} added`);
          setOpen(null);
        }}
      />
    );
  }

  const search = query.trim().toLowerCase();
  const list = people
    .filter((p) => (p.name + p.bank).toLowerCase().includes(search))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <BackTitle
        title="People"
        onBack={back}
        aside={
          <button
            onClick={() => setOpen("new")}
            className="press flex h-11 items-center gap-1.5 rounded-full bg-accent pl-3 pr-4 text-sm font-bold text-accent-foreground"
          >
            <PlusIcon /> Add
          </button>
        }
      />
      <div className="mt-4">
        <SearchField
          value={query}
          onChange={setQuery}
          label="Search people"
          placeholder="Search name or bank"
        />
      </div>
      <p className="mt-5 text-sm text-muted-foreground">Tap a person to edit or delete them.</p>
      <ul className="mt-3 divide-y divide-border rounded-2xl bg-card px-5 py-1 shadow-card">
        {list.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => setOpen(p)}
              className="press flex w-full items-center gap-3 py-3 text-left"
            >
              <Initials>{p.initials}</Initials>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{accountOf(p)}</span>
              </span>
              <ChevronIcon className="size-4 text-muted-foreground" />
            </button>
          </li>
        ))}
        {list.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            {search ? "No one matches that search." : "No people yet. Tap Add to start."}
          </li>
        )}
      </ul>
    </div>
  );
}
