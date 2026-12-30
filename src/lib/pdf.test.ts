import assert from "node:assert/strict";
import { test } from "node:test";
import { makePdf } from "@/lib/pdf";

test("every object in the PDF starts where the table says", () => {
  const picture = new Uint8Array([0xff, 0xd8, 0x80, 0x0a, 0xff, 0xd9]);
  const file = makePdf(
    picture,
    [2, 2],
    [420, 595],
    [
      { text: "Rana (Studio)", x: 32, y: 50, size: 16 },
      { text: "\u0631\u0646\u0627", x: 32, y: 80, size: 16 },
    ],
  );
  const text = Buffer.from(file).toString("latin1");
  const table = Number(/startxref\n(\d+)/.exec(text)?.[1]);
  assert.ok(text.slice(table).startsWith("xref\n0 7\n"));
  const starts = [...text.slice(table).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]));
  assert.equal(starts.length, 6);
  starts.forEach((start, i) => assert.ok(text.slice(start).startsWith(`${i + 1} 0 obj\n`)));
  assert.ok(text.includes("(Rana \\(Studio\\)) Tj"));
  assert.equal(text.match(/ Tj ET/g)?.length, 1);
});
