import assert from "node:assert/strict";
import { test } from "node:test";
import {
  groupsOf,
  inMonths,
  isOnTheWay,
  limitUsed,
  monthsOf,
  readAccount,
  receiveCliq,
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
  assert.equal(new Set(invoices.map((i) => i.number)).size, invoices.length);
  const paid = invoices.filter((i) => i.txnId);
  assert.equal(paid.length, txns.filter((x) => x.invoiceNumber).length);
  for (const invoice of paid) {
    const txn = txns.find((x) => x.id === invoice.txnId);
    assert.equal(txn?.merchant, invoice.client);
    assert.equal(txn?.amount, invoice.amount);
    assert.equal(txn?.invoiceNumber, invoice.number);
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

test("a CliQ transfer pays an invoice only with its number and the same amount", () => {
  const status = () => statusOf(readAccount().invoices.find((i) => i.number === 1042)!);
  receiveCliq("Omar Khalil", 449, "1042");
  assert.equal(status(), "unpaid");
  receiveCliq("Omar Khalil", 450, "1042");
  assert.equal(status(), "paid");
});
