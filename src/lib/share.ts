import { Share } from "@capacitor/share";
import { toast } from "sonner";
import { statusOf } from "@/lib/account";
import { dayLabel, money, t } from "@/lib/i18n";
import { ownAccount, owner, type Invoice, type Txn } from "@/lib/mock-data";

/** Opens the phone's share sheet. Copies the text where there is none. */
async function share(title: string, lines: (string | false | undefined)[]) {
  const text = lines.filter(Boolean).join("\n");
  if ((await Share.canShare()).value) {
    // Closing the share sheet without picking an app rejects. That is not an error.
    await Share.share({ title, text }).catch(() => {});
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast(t("Copied. Paste it in a message."));
  } catch {
    toast(t("Sharing isn't available on this device"));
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

export const shareInvoice = (invoice: Invoice) =>
  share(t("Invoice {n}", { n: invoice.number }), [
    statusOf(invoice) === "late" && t("A reminder: this invoice is late."),
    t("Invoice {n} from {name}", { n: invoice.number, name: t(owner.name) }),
    t(invoice.work),
    `${t("Amount")}: ${money(invoice.amount)}`,
    `${t("Due")}: ${dayLabel(invoice.due)}`,
    `${t("Pay to")}: ${t("Wared")} ${ownAccount}`,
  ]);
