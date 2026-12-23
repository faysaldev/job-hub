import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { inflateRawSync } from "node:zlib";
import { AppError } from "../../lib/errors";
import { looksLikeDocx } from "../Asset/asset.policy";

export type ResumeText = { text: string; links: string[] };
const MAX_TEXT = 100_000;
const UNREADABLE = "This file could not be read. Try saving it again as a PDF or DOCX.";

/* PDFs are complex and come from strangers, so they are read in a separate thread with little memory and a time
 * limit: a hostile file can only stop itself. The code is a string because the same file runs from TypeScript in
 * development and from dist/ in production. */
const PDF_WORKER = `
const { parentPort, workerData } = require("node:worker_threads");
(async () => {
  const { getDocumentProxy } = await import(workerData.library);
  const pdf = await getDocumentProxy(workerData.bytes, { isEvalSupported: false, disableFontFace: true, stopAtErrors: false, verbosity: 0 });
  let text = "";
  const links = [];
  for (let number = 1; number <= Math.min(pdf.numPages, 10) && text.length < workerData.max; number++) {
    const page = await pdf.getPage(number);
    const { items } = await page.getTextContent();
    const lines = [];
    let line;
    for (const item of items) {
      if (typeof item.str !== "string") continue;
      const [, , , , x, y] = item.transform;
      if (item.str.trim()) {
        line ??= { text: "", x, y, end: x };
        // Text far to the right on the same line (often dates) is a separate column.
        if (line.text && Math.abs(y - line.y) < 2 && x - line.end > 12) line.text += "\\t";
        line.end = x + item.width;
      }
      if (line) line.text += item.str;
      if (item.hasEOL && line) { lines.push(line); line = undefined; }
    }
    if (line) lines.push(line);
    for (const row of lines) {
      // Right-aligned dates are often stored apart from their line. Put them back beside the text at the same height.
      if (row.text.length <= 40 && /(19|20)\\d{2}/.test(row.text)) {
        const beside = lines.filter((other) => other !== row && !other.moved && Math.abs(other.y - row.y) < 4 && other.x < row.x)
          .sort((one, two) => two.x - one.x)[0];
        if (beside) { beside.text += "\\t" + row.text; row.moved = true; }
      }
    }
    text += lines.filter((row) => !row.moved).map((row) => row.text).join("\\n") + "\\n";
    for (const note of await page.getAnnotations()) if (typeof note.url === "string") links.push(note.url);
  }
  parentPort.postMessage({ text: text.slice(0, workerData.max), links: links.slice(0, 50) });
})().catch((error) => parentPort.postMessage({ error: String((error && error.name) || "Error") }));`;

const pdfText = (bytes: Buffer) => new Promise<ResumeText>((resolve, reject) => {
  const worker = new Worker(PDF_WORKER, { eval: true, resourceLimits: { maxOldGenerationSizeMb: 256 }, env: {}, stdout: true, stderr: true,
    workerData: { bytes: new Uint8Array(bytes), max: MAX_TEXT, library: pathToFileURL(require.resolve("unpdf")).href } });
  const finish = (action: () => void) => { clearTimeout(timer); void worker.terminate(); action(); };
  const fail = (message = UNREADABLE) => finish(() => reject(new AppError(message, 422)));
  const timer = setTimeout(() => fail("This PDF took too long to read. Try a simpler file."), 15_000);
  worker.once("message", (result: ResumeText & { error?: string }) => !result.error ? finish(() => resolve(result)) :
    fail(result.error === "PasswordException" ? "This PDF is password protected. Upload one without a password." : undefined));
  worker.once("error", () => fail());
  worker.once("exit", () => fail()); // Ignored when a result already arrived.
});

/** Unpack the few XML files that hold a DOCX's text. looksLikeDocx has already checked the ZIP directory. */
const docxParts = (zip: Buffer) => {
  let end = zip.length - 22;
  while (zip.readUInt32LE(end) !== 0x06054b50) end--;
  let cursor = zip.readUInt32LE(end + 16);
  const parts = new Map<string, string>();
  for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
    const nameLength = zip.readUInt16LE(cursor + 28);
    const name = zip.toString("utf8", cursor + 46, cursor + 46 + nameLength);
    if (/^word\/(document|header\d*|_rels\/document\.xml)\.(xml|rels)$/.test(name)) {
      const local = zip.readUInt32LE(cursor + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const raw = zip.subarray(start, start + zip.readUInt32LE(cursor + 20));
      // The size limit stops a small file that unpacks to gigabytes.
      parts.set(name, (zip.readUInt16LE(cursor + 10) ? inflateRawSync(raw, { maxOutputLength: 20_000_000 }) : raw).toString("utf8"));
    }
    cursor += 46 + nameLength + zip.readUInt16LE(cursor + 30) + zip.readUInt16LE(cursor + 32);
  }
  return parts;
};
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
const plain = (xml: string) => xml.replace(/&(#x?[0-9a-f]+|\w+);/gi, (whole, name: string) => {
  if (name[0] !== "#") return ENTITIES[name] ?? whole;
  const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
});
const docxText = (bytes: Buffer): ResumeText => {
  if (!looksLikeDocx(bytes)) throw new AppError(UNREADABLE, 422);
  try {
    const parts = docxParts(bytes);
    const read = (xml: string) => plain(xml.replace(/<w:tab\b[^>]*\/>/g, "\t").replace(/<w:br\b[^>]*\/>|<\/w:p>/g, "\n")
      // A list paragraph has no visible bullet in the XML, so add one.
      .replace(/<w:numPr\b[^>]*>/g, "\u2022 ").replace(/<[^>]*>/g, ""));
    const headers = [...parts].filter(([name]) => name.startsWith("word/header")).map(([, xml]) => read(xml));
    const links = [...(parts.get("word/_rels/document.xml.rels") || "").matchAll(/Target="(https?:[^"]+)"/g)].map((match) => plain(match[1]));
    return { text: [...headers, read(parts.get("word/document.xml") || "")].join("\n").slice(0, MAX_TEXT), links: links.slice(0, 50) };
  } catch { throw new AppError(UNREADABLE, 422); }
};

export const resumeText = async (bytes: Buffer, mimeType: string): Promise<ResumeText> => {
  const result = mimeType === "application/pdf" ? await pdfText(bytes) : docxText(bytes);
  if (result.text.replace(/\s/g, "").length < 40)
    throw new AppError("No text found. This looks like a scanned image; export your resume as a normal PDF or DOCX.", 422);
  return result;
};
