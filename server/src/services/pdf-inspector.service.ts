import { getDocumentProxy } from "unpdf";

/** Central thresholds for rich-text vs. scanned PDF detection. */
export const PDF_INSPECTION_CONFIG = {
  maxFileSizeBytes: 50 * 1024 * 1024, // 50 MB
  headerBandRatio: 0.08, // Ignore top 8% of each page
  footerBandRatio: 0.08, // Ignore bottom 8% of each page
  repeatedLinePageRatio: 0.5, // Lines appearing on >= 50% of pages (when >= 3 pages)
  minRepeatedLinePages: 3,
  minBodyAlnumChars: 50, // Minimum alphanumeric body chars for a page to count as text-rich
  minBodyWords: 10, // Minimum word tokens for a page to count as text-rich
  maxScannedPageRatio: 0.3, // Reject if > 30% of pages are scanned/low-text
} as const;

export type PdfErrorCode = "INVALID_FILE" | "ENCRYPTED_PDF" | "CORRUPT_PDF" | "SCANNED_PDF";

export interface PdfInspectionDetails {
  totalPages: number;
  scannedPages: number;
  scannedRatio: number;
  thresholdRatio: number;
}

export interface PdfInspectionResult {
  totalPages: number;
  scannedPages: number;
  scannedRatio: number;
  richTextPages: number;
}

export class PdfInspectionError extends Error {
  readonly code: PdfErrorCode;
  readonly status: 400 | 422;
  readonly details?: PdfInspectionDetails;

  constructor(
    code: PdfErrorCode,
    message: string,
    status: 400 | 422,
    details?: PdfInspectionDetails,
  ) {
    super(message);
    this.name = "PdfInspectionError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

interface PositionedLine {
  text: string;
  normalized: string;
}

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

/** Verifies the raw bytes start with the PDF magic header. */
export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PDF_MAGIC.length) return false;
  return PDF_MAGIC.every((byte, idx) => bytes[idx] === byte);
}

function normalizeLine(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b\d+\b/g, "#") // Collapse varying page numbers in headers/footers
    .replace(/\s+/g, " ")
    .trim();
}

function countAlnum(text: string): number {
  const matches = text.match(/[\p{L}\p{N}]/gu);
  return matches ? matches.length : 0;
}

function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}]+/gu);
  return matches ? matches.length : 0;
}

function groupIntoBodyLines(
  items: Array<{ str?: string; transform?: number[]; height?: number }>,
  pageHeight: number,
): PositionedLine[] {
  const minBodyY = pageHeight * PDF_INSPECTION_CONFIG.footerBandRatio;
  const maxBodyY = pageHeight * (1 - PDF_INSPECTION_CONFIG.headerBandRatio);

  // Bucket text runs by rounded Y position to reconstruct visual lines.
  const lineBuckets = new Map<number, string[]>();

  for (const item of items) {
    const raw = typeof item.str === "string" ? item.str.trim() : "";
    if (!raw) continue;

    const y = Array.isArray(item.transform) && typeof item.transform[5] === "number"
      ? item.transform[5]
      : pageHeight / 2;

    if (y < minBodyY || y > maxBodyY) continue;

    const bucketKey = Math.round(y / 3) * 3;
    const bucket = lineBuckets.get(bucketKey);
    if (bucket) {
      bucket.push(raw);
    } else {
      lineBuckets.set(bucketKey, [raw]);
    }
  }

  const lines: PositionedLine[] = [];
  for (const parts of lineBuckets.values()) {
    const text = parts.join(" ").trim();
    if (!text) continue;
    lines.push({ text, normalized: normalizeLine(text) });
  }

  return lines;
}

/**
 * Inspects a PDF in memory (no disk storage) to verify it has selectable body text.
 * Strips top/bottom margin bands and repeated running lines before scoring each page.
 */
export async function inspectPdf(bytes: Uint8Array): Promise<PdfInspectionResult> {
  if (!hasPdfMagicBytes(bytes)) {
    throw new PdfInspectionError(
      "INVALID_FILE",
      "The uploaded file is not a valid PDF document.",
      400,
    );
  }

  let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
  try {
    // Copy buffer so pdf.js worker transfer cannot detach the caller's Uint8Array.
    pdf = await getDocumentProxy(bytes.slice());
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (/password/i.test(message)) {
      throw new PdfInspectionError(
        "ENCRYPTED_PDF",
        "Password-protected PDFs are not supported. Please remove the password and try again.",
        422,
      );
    }
    throw new PdfInspectionError(
      "CORRUPT_PDF",
      "Could not read this PDF. The file may be corrupted or unsupported.",
      422,
    );
  }

  try {
    const totalPages = pdf.numPages;
    if (!totalPages || totalPages < 1) {
      throw new PdfInspectionError(
        "CORRUPT_PDF",
        "This PDF contains no readable pages.",
        422,
      );
    }

    const pageLines: PositionedLine[][] = [];
    const linePageFrequency = new Map<string, number>();

    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      try {
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        const lines = groupIntoBodyLines(
          textContent.items as Array<{ str?: string; transform?: number[]; height?: number }>,
          viewport.height,
        );

        pageLines.push(lines);

        // Count distinct pages where each normalized line appears.
        const seenOnPage = new Set<string>();
        for (const line of lines) {
          if (line.normalized && !seenOnPage.has(line.normalized)) {
            seenOnPage.add(line.normalized);
            linePageFrequency.set(
              line.normalized,
              (linePageFrequency.get(line.normalized) ?? 0) + 1,
            );
          }
        }
      } finally {
        page.cleanup();
      }
    }

    // Identify repeated running headers/footers that crept into the body area.
    const repeatedLines = new Set<string>();
    if (totalPages >= PDF_INSPECTION_CONFIG.minRepeatedLinePages) {
      for (const [normalized, pageCount] of linePageFrequency.entries()) {
        if (pageCount / totalPages >= PDF_INSPECTION_CONFIG.repeatedLinePageRatio) {
          repeatedLines.add(normalized);
        }
      }
    }

    let scannedPages = 0;
    for (const lines of pageLines) {
      const bodyText = lines
        .filter((line) => !repeatedLines.has(line.normalized))
        .map((line) => line.text)
        .join(" ");

      const alnumCount = countAlnum(bodyText);
      const wordCount = countWords(bodyText);

      const isScannedOrEmpty =
        alnumCount < PDF_INSPECTION_CONFIG.minBodyAlnumChars ||
        wordCount < PDF_INSPECTION_CONFIG.minBodyWords;

      if (isScannedOrEmpty) scannedPages += 1;
    }

    const scannedRatio = scannedPages / totalPages;
    if (scannedRatio > PDF_INSPECTION_CONFIG.maxScannedPageRatio) {
      const percent = Math.round(scannedRatio * 100);
      const thresholdPercent = Math.round(PDF_INSPECTION_CONFIG.maxScannedPageRatio * 100);

      throw new PdfInspectionError(
        "SCANNED_PDF",
        `Upload rejected: ${scannedPages} of ${totalPages} pages (${percent}%) appear to be scanned or lack selectable body text, exceeding the ${thresholdPercent}% limit. Only text-rich PDFs are supported right now.`,
        422,
        {
          totalPages,
          scannedPages,
          scannedRatio,
          thresholdRatio: PDF_INSPECTION_CONFIG.maxScannedPageRatio,
        },
      );
    }

    return {
      totalPages,
      scannedPages,
      scannedRatio,
      richTextPages: totalPages - scannedPages,
    };
  } finally {
    const proxy = pdf as { destroy?: () => Promise<void>; cleanup?: () => Promise<void> };
    if (typeof proxy.destroy === "function") {
      await proxy.destroy();
    } else if (typeof proxy.cleanup === "function") {
      await proxy.cleanup();
    }
  }
}
