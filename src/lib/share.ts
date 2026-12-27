import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { toast } from "sonner";
import { statusOf } from "@/lib/account";
import { dayKey, dayLabel, money, t } from "@/lib/i18n";
import type { Invoice, Txn } from "@/lib/mock-data";
import { isNative } from "@/lib/native";
import type { User } from "@/lib/user";

/** Opens the phone's share sheet. Copies the text where there is none. False if it was not shared. */
async function share(title: string, lines: (string | false | undefined)[]) {
  const text = lines.filter(Boolean).join("\n");
  if ((await Share.canShare()).value) {
    // Closing the share sheet without picking an app rejects. That is not an error.
    return Share.share({ title, text }).then(
      () => true,
      () => false,
    );
  }
  try {
    await navigator.clipboard.writeText(text);
    toast(t("Copied. Paste it in a message."));
    return true;
  } catch {
    toast(t("Sharing isn't available on this device"));
    return false;
  }
}

/** Never includes the balance. */
export const shareReceipt = (txn: Txn) =>
  share(t("Wared receipt"), [
    t("Wared receipt"),
    `${t(txn.amount < 0 ? "Paid to" : "Received from")} ${t(txn.merchant)}`,
    money(Math.abs(txn.amount)),
    dayLabel(txn.day),
    txn.note && `${t("Note")}: ${txn.note}`,
  ]);

export const shareInvoice = (invoice: Invoice, from: User) =>
  share(t("Invoice {n}", { n: invoice.number }), [
    statusOf(invoice) === "late" && t("A reminder: this invoice is late."),
    t("Invoice {n} from {name}", { n: invoice.number, name: t(from.business ?? from.name) }),
    t(invoice.work),
    `${t("Amount")}: ${money(invoice.amount)}`,
    `${t("Due")}: ${dayLabel(invoice.due)}`,
    `${t("Pay with CliQ to")}: ${from.cliqName}`,
    `${t("Write this in the note")}: ${invoice.number}`,
    t("This is a demo invoice. Please don't pay it."),
  ]);

/** Quotes a cell, and stops spreadsheets from running a typed name or note as a formula. */
const cell = (value: string | number) => {
  const text =
    typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

/** Saves payments as a file that opens in Excel. Never includes the balance. */
export async function downloadPayments(txns: Txn[]) {
  const rows = [
    ["Date", "Name", "Type", "Invoice", "Money in", "Money out", "Note"].map((h) => t(h)),
    ...txns.map((x) => [
      x.day,
      t(x.merchant),
      t(x.category),
      x.invoiceNumber ?? "",
      x.amount > 0 ? x.amount.toFixed(3) : "",
      x.amount < 0 ? Math.abs(x.amount).toFixed(3) : "",
      x.note ?? "",
    ]),
  ];
  // The first character tells Excel that the file has Arabic letters.
  const data = "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const name = `wared-payments-${dayKey()}.csv`;

  try {
    if (isNative) {
      const { uri } = await Filesystem.writeFile({
        path: name,
        data,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({ title: name, files: [uri] }).catch(() => {});
      return;
    }
    const file = new File([data], name, { type: "text/csv" });
    // Phones handle a file best in the share sheet, where it can be saved or sent.
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch(() => {});
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    toast(t("Your file is ready. It opens in Excel."));
  } catch {
    toast(t("The file couldn't be saved. Try again."));
  }
}
