import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardSecrets,
  groupsOf,
  inMonths,
  isOnTheWay,
  limitUsed,
  monthsOf,
  readAccount,
  replaceCard,
  setFrozen,
  totalsOf,
  asSent,
  cancelInvoice,
  leftOf,
  match,
  maybeFor,
  owed,
  receiveCliq,
  removeDraft,
  saveDraft,
  unmatch,
  unmatched,
  markSent,
  sendMoney,
  spentOn,
  statusOf,
  topPlaces,
  weekOf,
  workingDaysFrom,
} from "@/lib/account";
import { dayKey } from "@/lib/i18n";
import {
  openingBalance,
  sampleCards,
  sampleInvoices,
  samplePeople,
  sampleTransactions,
} from "@/lib/mock-data";
import { setPreview } from "@/lib/preview";
import { ibanOf, spaced } from "@/lib/user";

const txns = sampleTransactions();
const fils = (value: number) => Math.round(value * 1000);
const add = (values: number[]) => values.reduce((all, v) => all + fils(v), 0);
const out = (list: typeof txns) => list.filter((x) => x.amount < 0);
const omar = samplePeople.find((p) => p.name === "Omar Khalil")!;
const yazan = samplePeople.find((p) => p.name === "Yazan Odeh")!;

test("the sample payments are in order and have their own ids", () => {
  assert.equal(new Set(txns.map((x) => x.id)).size, txns.length);
  assert.deepEqual(
    txns.map((x) => x.day),
    txns.map((x) => x.day).sort((a, b) => b.localeCompare(a)),
  );
});

test("the week on Home adds up to the payments of the last seven days", () => {
  const week = weekOf(txns);
  assert.equal(week.length, 7);
  assert.equal(week.at(-1)?.day, dayKey());
  const listed = out(txns).filter((x) => x.day >= dayKey(-6));
  assert.equal(add(week.map((w) => w.amount)), -add(listed.map((x) => x.amount)));
  assert.equal(add(week.map((w) => w.amount)), 406_600);
});

test("each card has spent what its payments add up to", () => {
  const spent = sampleCards.map((card) => spentOn(card, txns));
  assert.deepEqual(spent, [612.4, 94.65, 457.9]);
  assert.equal(limitUsed(sampleCards[2]!, txns), 92);
});

test("the months, the types and the top places come from the same payments", () => {
  for (const count of [6, 12]) {
    const months = monthsOf(txns, count);
    const inside = inMonths(txns, months);
    const total = add(months.map((m) => m.spent));
    assert.equal(months.length, count);
    assert.equal(total, -add(out(inside).map((x) => x.amount)));
    assert.equal(add(groupsOf(inside).map((g) => g.amount)), total);
    assert.ok(months.every((m) => m.income > 0 || m.key === dayKey().slice(0, 7)));
    for (const place of topPlaces(inside)) {
      const there = out(inside).filter((x) => x.merchant === place.name);
      assert.equal(fils(place.amount), -add(there.map((x) => x.amount)));
    }
  }
  assert.equal(inMonths(txns, monthsOf(txns, 12)).length, txns.length);
});

test("every paid sample invoice has its payment, for the same client and amount", () => {
  const invoices = sampleInvoices();
  const numbers = invoices.flatMap((i) => i.number ?? []);
  assert.equal(new Set(numbers).size, numbers.length);
  const paid = invoices.filter((i) => statusOf(i) === "paid");
  const { transactions } = readAccount();
  assert.equal(paid.length, transactions.filter((x) => x.invoiceNumbers).length);
  for (const invoice of paid) {
    const txn = transactions.find((x) => x.id === invoice.payments[0]?.txnId);
    assert.equal(txn?.merchant, invoice.client);
    assert.equal(txn?.amount, invoice.amount);
    assert.deepEqual(txn?.invoiceNumbers, [invoice.number]);
  }
});

test("working days skip Friday and Saturday", () => {
  assert.equal(workingDaysFrom("2026-12-30", 2), "2027-01-03"); // Wednesday to Sunday
  assert.equal(workingDaysFrom("2026-12-27", 2), "2026-12-29"); // Sunday to Tuesday
});

test("a transfer changes the account only when it goes through", async () => {
  setPreview({ connection: "offline" });
  const before = readAccount();
  assert.deepEqual(await sendMoney(omar, 120, null, ""), { problem: "offline" });
  assert.equal(readAccount(), before);

  setPreview({ connection: "normal" });
  const answer = await sendMoney(omar, 0.1, "Services", " Thanks ");
  assert.ok("txn" in answer);
  assert.equal(readAccount().balance, openingBalance - 0.1);
  assert.equal(readAccount().transactions[0], answer.txn);
  assert.equal(answer.txn.note, "Thanks");
  assert.ok(isOnTheWay(answer.txn));

  const instant = await sendMoney(yazan, 0.2, null, "");
  assert.ok("txn" in instant && !isOnTheWay(instant.txn));
  assert.equal(fils(readAccount().balance), fils(openingBalance) - 300);
});

const byNumber = (number: number) => readAccount().invoices.find((i) => i.number === number)!;

test("a CliQ transfer with the invoice number pays all of it, or a part", () => {
  const before = owed(readAccount().invoices).total;
  receiveCliq("Omar Khalil", 100.1, "1042");
  assert.equal(statusOf(byNumber(1042)), "part");
  assert.equal(leftOf(byNumber(1042)), 349.9);
  assert.equal(fils(owed(readAccount().invoices).total), fils(before) - 100_100);
  // More than what is left: the rest stays free for another invoice.
  receiveCliq("Omar Khalil", 400, "1042");
  assert.equal(statusOf(byNumber(1042)), "paid");
  assert.equal(unmatched(readAccount().transactions[0]!, readAccount().invoices), 50.1);
});

test("a payment without a note is only suggested, and can be matched and taken back", () => {
  const invoice = byNumber(1041);
  const [petra] = maybeFor(invoice, readAccount());
  assert.equal(petra?.amount, 750);
  assert.equal(statusOf(invoice), "late");
  const undo = match(petra!, invoice);
  assert.equal(statusOf(byNumber(1041)), "paid");
  assert.equal(unmatched(petra!, readAccount().invoices), 200);
  const shown = () => readAccount().transactions.find((x) => x.id === petra!.id);
  assert.deepEqual(shown()?.invoiceNumbers, [1041]);
  undo();
  assert.equal(statusOf(byNumber(1041)), "late");
  assert.equal(shown()?.invoiceNumbers, undefined);
  match(petra!, byNumber(1041));
  const redo = unmatch(petra!.id, invoice.id);
  redo();
  assert.equal(statusOf(byNumber(1041)), "paid");
});

test("a draft is not owed and has no number until it is sent", () => {
  const before = owed(readAccount().invoices);
  const draft = saveDraft({ client: "Dina Saleh", work: "Logo", amount: 100, days: 7 });
  saveDraft({ client: "Dina Saleh", work: "Logo", amount: 90, days: 30 }, draft.id);
  assert.deepEqual(owed(readAccount().invoices), before);
  const latest = () => readAccount().invoices.find((i) => i.id === draft.id)!;
  assert.equal(statusOf(latest()), "draft");
  assert.equal(latest().number, undefined);
  assert.equal(asSent(latest()).number, 1044);
  markSent(draft.id);
  assert.equal(latest().number, 1044);
  assert.equal(latest().due, dayKey(30));
  assert.equal(owed(readAccount().invoices).total, before.total + 90);

  // Cancelled: nobody owes it, money can't land on it, and the number is not used again.
  cancelInvoice(draft.id);
  assert.deepEqual(owed(readAccount().invoices), before);
  receiveCliq("Dina Saleh", 90, "1044");
  assert.equal(statusOf(latest()), "cancelled");
  const next = saveDraft({ client: "Dina Saleh", work: "Logo", amount: 90, days: 7 });
  assert.equal(asSent(next).number, 1045);
  const undo = removeDraft(next);
  assert.ok(!readAccount().invoices.some((i) => i.id === next.id));
  undo();
  assert.ok(readAccount().invoices.some((i) => i.id === next.id));
});

test("an IBAN has 30 characters, right check digits and the end of the account", () => {
  const ibans = ["sample", "a", crypto.randomUUID(), crypto.randomUUID()].map((id) =>
    ibanOf({ id, last4: "4821" }),
  );
  assert.equal(new Set(ibans).size, ibans.length);
  for (const iban of ibans) {
    assert.match(iban, /^JO\d{2}[A-Z]{4}\d{18}4821$/);
    const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) =>
      String(c.charCodeAt(0) - 55),
    );
    assert.equal(BigInt(digits) % 97n, 1n);
    assert.equal(spaced(iban).replace(/ /g, ""), iban);
  }
});

test("a shown card number keeps its last digits and can't be a real card", () => {
  for (const card of [...sampleCards, { ...sampleCards[0]!, id: "x", last4: "0000" }]) {
    const { number, cvv } = cardSecrets(card);
    assert.match(number, new RegExp(`^[45]\\d{11}${card.last4}$`));
    assert.match(cvv, /^\d{3}$/);
    const check = [...number].reverse().reduce((all, d, i) => {
      const n = Number(d) * (i % 2 ? 2 : 1);
      return all + (n > 9 ? n - 9 : n);
    }, 0);
    assert.notEqual(check % 10, 0);
  }
});

test("a replaced card gets a new number and keeps its limit and activity", () => {
  const before = readAccount().cards.find((c) => c.id === "c1")!;
  const spent = spentOn(before, readAccount().transactions);
  setFrozen("c1", true);
  const last4 = replaceCard("c1");
  const after = readAccount().cards.find((c) => c.id === "c1")!;
  assert.equal(after.last4, last4);
  assert.equal(after.frozen, false);
  assert.equal(after.limit, before.limit);
  assert.equal(spentOn(after, readAccount().transactions), spent);
});

test("the totals of the months add up to all payments", () => {
  const months = [...new Set(txns.map((x) => x.day.slice(0, 7)))];
  const parts = months.map((m) => totalsOf(txns.filter((x) => x.day.startsWith(m))));
  const all = totalsOf(txns);
  assert.equal(
    parts.reduce((n, p) => n + fils(p.income), 0),
    fils(all.income),
  );
  assert.equal(
    parts.reduce((n, p) => n + fils(p.spent), 0),
    fils(all.spent),
  );
});
