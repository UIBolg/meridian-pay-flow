import { useEffect, useState } from "react";
import { asSent, leftOf, paidOf, statusOf } from "@/lib/account";
import { dayKey, formatDate, isArabic, money, t } from "@/lib/i18n";
import type { Invoice } from "@/lib/mock-data";
import { makePdf, type PdfText } from "@/lib/pdf";
import { businessOf, ibanOf, spaced, type User } from "@/lib/user";

/** A5, in points. It prints well, and it can be read on a phone without zooming. */
const WIDTH = 420;
const HEIGHT = 595;
const EDGE = 32;
const SCALE = 3;
const family = '"Manrope Variable", "Readex Pro Variable", sans-serif';

const fullDate = (day: string) =>
  formatDate(new Date(`${day}T12:00`), { day: "numeric", month: "long", year: "numeric" });

/** Very long names need more room, so the page is drawn again, only taller. */
function drawPage(
  invoice: Invoice,
  owner: User,
  color: (name: string) => string,
  height = HEIGHT,
): { canvas: HTMLCanvasElement; texts: PdfText[]; height: number } {
  const rtl = isArabic();
  const texts: PdfText[] = [];
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.scale(SCALE, SCALE);
  ctx.direction = rtl ? "rtl" : "ltr";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, WIDTH, height);

  /** Writes from the start of the line, or up to its end. Long text gets more lines. Returns the last y. */
  const write = (
    text: string,
    y: number,
    { size = 13, weight = 400, tone = "foreground", end = false, inset = 0, width = 0 } = {},
  ) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = color(tone);
    const right = end !== rtl;
    ctx.textAlign = right ? "right" : "left";
    const x = right ? WIDTH - EDGE - inset : EDGE + inset;
    const room = width || WIDTH - 2 * (EDGE + inset);
    const lines: string[] = [];
    for (const word of text.split(" ")) {
      const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
      if (lines.length && ctx.measureText(longer).width <= room) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    lines.forEach((line, i) => {
      const at = y + i * size * 1.4;
      // A single long word is made narrower, so it never runs off the page.
      ctx.fillText(line, x, at, room);
      const plain = line.replace(/\u00a0/g, " ").replace(/\u200e/g, "");
      const from = right ? x - Math.min(ctx.measureText(line).width, room) : x;
      texts.push({ text: plain, x: from, y: at, size });
    });
    return y + (lines.length - 1) * size * 1.4;
  };
  const rule = (y: number) => {
    ctx.fillStyle = color("border");
    ctx.fillRect(EDGE, y, WIDTH - 2 * EDGE, 1);
  };
  const row = (label: string, value: string, y: number, strong = false) => {
    write(label, y, { tone: "muted-foreground", width: 130 });
    return write(value, y, { weight: strong ? 700 : 400, end: true, width: 215 });
  };

  const status = statusOf(invoice);
  const paid = paidOf(invoice);
  const left = leftOf(invoice);
  const open = status !== "paid" && status !== "cancelled";

  let y = write(businessOf(owner), 50, { size: 16, weight: 700, width: 220 });
  write(t("Invoice {n}", { n: invoice.number ?? "" }), 50, {
    size: 13,
    tone: "muted-foreground",
    end: true,
    width: 120,
  });
  y += 20;
  ctx.fillStyle = color("accent");
  ctx.fillRect(EDGE, y, WIDTH - 2 * EDGE, 2);

  // What the client has to do comes first.
  y += 38;
  write(t(open ? "To pay" : status === "paid" ? "Paid" : "Cancelled, nothing to pay"), y, {
    tone: open ? "muted-foreground" : status === "paid" ? "success" : "destructive",
    weight: open ? 400 : 700,
  });
  y = write(money(open ? left : invoice.amount), y + 36, { size: 32, weight: 700 });

  y += 38;
  y = row(t("For"), t(invoice.client), y, true) + 26;
  y = row(t("Date"), fullDate(invoice.sentOn ?? dayKey()), y) + 26;
  y = row(t("Due"), fullDate(invoice.due), y) + 16;
  rule(y);
  y += 24;
  write(money(invoice.amount), y, { weight: 700, end: true });
  y = write(t(invoice.work), y, { width: 220 }) + 16;
  rule(y);
  if (paid > 0 && open) {
    y = row(t("Already paid"), money(paid), y + 24);
    y = row(t("Left to pay"), money(left), y + 26, true);
  } else if (open) y = row(t("Total"), money(invoice.amount), y + 24, true);

  if (open) {
    y += 28;
    ctx.fillStyle = color("accent-soft");
    ctx.fillRect(EDGE, y, WIDTH - 2 * EDGE, 190);
    write(t("How to pay with CliQ"), y + 30, { size: 14, weight: 700, inset: 18 });
    [
      t("1. Open your bank app and choose CliQ"),
      t("2. Send {amount} to {name}", { amount: money(left), name: owner.cliqName }),
      t("3. Write {n} in the note", { n: invoice.number ?? "" }),
    ].forEach((line, i) => write(line, y + 56 + i * 24, { inset: 18 }));
    write(t("Or by bank transfer to this IBAN"), y + 142, { size: 14, weight: 700, inset: 18 });
    write(spaced(ibanOf(owner)), y + 168, { inset: 18 });
    y += 190;
  }
  write(t("This is a demo invoice. Please don't pay it."), height - 28, {
    size: 12,
    tone: "muted-foreground",
  });

  const needed = Math.ceil(y + 60);
  return needed > height ? drawPage(invoice, owner, color, needed) : { canvas, texts, height };
}

export type InvoiceFile = { file: File; image: Blob };

/** Draws the invoice as the client gets it. The preview shows this same picture. */
export async function invoiceFile(invoice: Invoice, owner: User): Promise<InvoiceFile> {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(`--${name}`).trim();
  const names = [businessOf(owner), t(invoice.client), t(invoice.work)].join(" ");
  // The Arabic font is only downloaded when there are Arabic letters to draw.
  await Promise.all(
    [400, 700].map((weight) =>
      document.fonts.load(`${weight} 16px ${family}`, `${names} ${t("Invoice")} 0`),
    ),
  );

  const { canvas, texts, height } = drawPage(invoice, owner, color);
  const image = await new Promise<Blob>((done, fail) =>
    canvas.toBlob(
      (blob) => (blob ? done(blob) : fail(new Error("No picture"))),
      "image/jpeg",
      0.92,
    ),
  );
  const jpeg = new Uint8Array(await image.arrayBuffer());
  const pdf = makePdf(jpeg, [canvas.width, canvas.height], [WIDTH, height], texts);
  const name = `invoice-${invoice.number ?? "draft"}.pdf`;
  return { file: new File([pdf], name, { type: "application/pdf" }), image };
}

/**
 * The file, made when the invoice opens. Phones only open the share sheet right after a tap, so it
 * has to be ready by then. A draft already looks the way it will be sent.
 */
export function useInvoiceFile(invoice: Invoice, owner: User) {
  const [made, setMade] = useState<(InvoiceFile & { url: string }) | "failed" | null>(null);
  useEffect(() => {
    let url = "";
    let gone = false;
    setMade(null);
    invoiceFile(asSent(invoice), owner).then(
      (result) => {
        if (gone) return;
        url = URL.createObjectURL(result.image);
        setMade({ ...result, url });
      },
      () => !gone && setMade("failed"),
    );
    return () => {
      gone = true;
      URL.revokeObjectURL(url);
    };
  }, [invoice, owner]);
  return made;
}
