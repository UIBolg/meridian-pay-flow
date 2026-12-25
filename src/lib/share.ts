import { Share } from "@capacitor/share";
import { toast } from "sonner";
import { money, type Invoice, type Txn } from "@/lib/mock-data";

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
    toast("Copied. Paste it in a message.");
  } catch {
    toast("Sharing isn't available on this device");
  }
}

/** Never includes the balance. */
export const shareReceipt = (txn: Txn) =>
  share("Wared receipt", [
    "Wared receipt",
    `${txn.amount < 0 ? "Paid to" : "Received from"} ${txn.merchant}`,
    money(Math.abs(txn.amount)),
    txn.when,
    txn.note && `Note: ${txn.note}`,
  ]);

export const shareInvoice = (invoice: Invoice) =>
  share(`Invoice ${invoice.number}`, [
    invoice.status === "late" && "A reminder: this invoice is late.",
    `Invoice ${invoice.number} from Alex Moreau`,
    invoice.work,
    `${money(invoice.amount)}, due ${invoice.due}`,
    "Pay to: Wared •••• 4821",
  ]);
