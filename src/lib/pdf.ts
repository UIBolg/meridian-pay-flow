/** A line of text that can be searched and copied on top of a picture. Measured from the top left. */
export type PdfText = { text: string; x: number; y: number; size: number };

/**
 * A one-page PDF that holds a picture of the page. The browser draws the picture, so Arabic letters
 * join as they should. Latin text and numbers are added again, unseen, so they can be copied.
 */
export function makePdf(
  jpeg: Uint8Array,
  pixels: [number, number],
  page: [number, number],
  texts: PdfText[],
) {
  const [width, height] = page;
  const words = texts
    // The built-in font has no Arabic. In an Arabic line, the numbers and the CliQ name still count.
    .map((line) => ({ ...line, text: line.text.replace(/[^\x20-\x7e]+/g, " ").trim() }))
    .filter(({ text }) => /[a-z0-9]/i.test(text))
    .map(({ text, x, y, size }) => {
      const safe = text.replace(/[\\()]/g, "\\$&");
      return `BT /F1 ${size} Tf 3 Tr ${x.toFixed(1)} ${(height - y).toFixed(1)} Td (${safe}) Tj ET`;
    })
    .join("\n");
  const content = `q ${width} 0 0 ${height} 0 0 cm /Im1 Do Q\n${words}`;
  const objects: (string | Uint8Array)[][] = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents 4 0 R ` +
        "/Resources << /XObject << /Im1 5 0 R >> /Font << /F1 6 0 R >> >> >>",
    ],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
    [
      `<< /Type /XObject /Subtype /Image /Width ${pixels[0]} /Height ${pixels[1]} /ColorSpace /DeviceRGB ` +
        `/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      "\nendstream",
    ],
    ["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"],
  ];

  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  let size = 0;
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes);
    size += bytes.length;
  };

  add("%PDF-1.4\n");
  const starts = objects.map((object, i) => {
    const start = size;
    add(`${i + 1} 0 obj\n`);
    object.forEach(add);
    add("\nendobj\n");
    return start;
  });
  const table = size;
  add(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  starts.forEach((start) => add(`${String(start).padStart(10, "0")} 00000 n \n`));
  add(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);

  const file = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  return file;
}
