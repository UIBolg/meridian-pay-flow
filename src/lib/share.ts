import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { toast } from "sonner";
import { isOpen, leftOf, statusOf } from "@/lib/account";
import { dayKey, dayLabel, money, t } from "@/lib/i18n";
import type { Invoice, Txn } from "@/lib/mock-data";
import { isNative } from "@/lib/native";
import { BANK, businessOf, ibanOf, type User } from "@/lib/user";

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

export async function copyText(text: string, done: string) {
  toast.dismiss();
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast(t("It couldn't be copied. Press and hold the text to select it."));
  }
}

/** Everything a client needs to pay, and nothing else. */
export const shareDetails = (owner: User) =>
  share(t("Account details"), [
    t("Pay {name}", { name: businessOf(owner) }),
    `${t("CliQ name")}: ${owner.cliqName}`,
    `${t("IBAN")}: ${ibanOf(owner)}`,
    `${t("Bank")}: ${t(BANK)}`,
    t("Demo: this account isn't real. Please don't send money to it."),
  ]);

/** Never includes the balance. */
export const shareReceipt = (txn: Txn) =>
  share(t("Wared receipt"), [
    t("Wared receipt"),
    `${t(txn.amount < 0 ? "Paid to" : "Received from")} ${t(txn.merchant)}`,
    money(Math.abs(txn.amount)),
    dayLabel(txn.day),
    txn.note && `${t("Note")}: ${txn.note}`,
  ]);

/** The file on its own, for the phone's share sheet. */
const toBase64 = (file: File) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(file);
  });

/**
 * Hands over a file. Phones handle it best in the share sheet, where it can be saved or sent.
 * Computers save it. "closed" means that the share sheet was closed without choosing.
 */
async function giveFile(file: File, text?: string): Promise<"shared" | "closed" | "saved"> {
  const message = { title: file.name, ...(text && { text }) };
  if (isNative) {
    const { uri } = await Filesystem.writeFile({
      path: file.name,
      data: await toBase64(file),
      directory: Directory.Cache,
    });
    return Share.share({ ...message, files: [uri] }).then(
      () => "shared",
      () => "closed",
    );
  }
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ ...message, files: [file] });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "closed";
      // The browser didn't allow the share sheet, so the file is saved instead.
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return "saved";
}

/** Sends the invoice file with a short message. False if it didn't go out. */
export async function shareInvoice(invoice: Invoice, from: User, file: File) {
  // Once it is paid or cancelled, the file goes out on its own.
  const text = !isOpen(invoice)
    ? undefined
    : [
        statusOf(invoice) === "late" && t("A reminder: this invoice is late."),
        t("Invoice {n} from {name}", { n: invoice.number ?? "", name: businessOf(from) }),
        `${t("To pay")}: ${money(leftOf(invoice))}`,
        `${t("Due")}: ${dayLabel(invoice.due)}`,
        `${t("Pay with CliQ to")}: ${from.cliqName}`,
        `${t("Write this in the note")}: ${invoice.number}`,
        t("This is a demo invoice. Please don't pay it."),
      ]
        .filter(Boolean)
        .join("\n");
  try {
    const result = await giveFile(file, text);
    if (result === "closed") return false;
    const copied =
      result === "saved" &&
      !!text &&
      (await navigator.clipboard.writeText(text).then(
        () => true,
        () => false,
      ));
    toast(
      copied
        ? t("The file is saved and the message is copied. Send both to the client.")
        : result === "saved"
          ? t("The file is saved. Send it to the client.")
          : t("Invoice {n} sent", { n: invoice.number ?? "" }),
    );
    return true;
  } catch {
    toast(t("The file couldn't be saved. Try again."));
    return false;
  }
}

/** Quotes a cell, and stops spreadsheets from running a typed name or note as a formula. */
const cell = (value: string | number) => {
  const text =
    typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

/** Saves payments as a file that opens in Excel. Never includes the balance. `month` is like "2026-12". */
export async function downloadPayments(txns: Txn[], month = "") {
  const rows = [
    ["Date", "Name", "Type", "Invoice", "Money in", "Money out", "Note"].map((h) => t(h)),
    ...txns.map((x) => [
      x.day,
      t(x.merchant),
      t(x.category),
      x.invoiceNumbers?.join(" ") ?? "",
      x.amount > 0 ? x.amount.toFixed(3) : "",
      x.amount < 0 ? Math.abs(x.amount).toFixed(3) : "",
      x.note ?? "",
    ]),
  ];
  // The first character tells Excel that the file has Arabic letters.
  const data = "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const file = new File([data], `wared-payments-${month || dayKey()}.csv`, { type: "text/csv" });
  try {
    if ((await giveFile(file)) === "saved") toast(t("Your file is ready. It opens in Excel."));
  } catch {
    toast(t("The file couldn't be saved. Try again."));
  }
}
