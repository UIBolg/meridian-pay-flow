import { toast } from "sonner";
import { t } from "@/lib/i18n";

/** Says what changed, with time to take it back. It replaces the last message, so there is one "Undo". */
export function toastUndo(text: string, undo: () => void) {
  toast.dismiss();
  toast(text, { action: { label: t("Undo"), onClick: undo }, duration: 8000 });
}
