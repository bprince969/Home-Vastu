import sharp from "sharp";

export type DetectedFileType = "image" | "pdf";

// Magic-byte checks — never trust the extension or declared mime type.
export function detectFileType(buffer: Buffer): DetectedFileType | null {
  if (buffer.length >= 4 && buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return "pdf"; // %PDF
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image"; // JPEG
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image"; // PNG
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image"; // WEBP
  }
  return null;
}

const MAX_DIMENSION = 2000;

/** §2: WebP, max 2000px, EXIF/GPS stripped — `sharp` drops metadata by default unless withMetadata() is called. */
export async function processPlanImage(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer)
    .rotate() // apply EXIF orientation before we strip it
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();
}

/**
 * §5.6 Step 1 input method 2: "PDF or screenshot (first page rendered to an
 * image)". Everything downstream (AI reading, the confirm overlay, the
 * grid-editor fallback) only ever deals with a single image, so we convert
 * once here and never store the original PDF bytes.
 */
export async function pdfFirstPageToImage(buffer: Buffer): Promise<Buffer> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: MAX_DIMENSION, height: MAX_DIMENSION } });
    const dataUrl = `data:application/pdf;base64,${buffer.toString("base64")}`;
    await page.goto(dataUrl, { waitUntil: "networkidle" });
    await page.waitForTimeout(300); // let the built-in PDF viewer finish its first paint
    return await page.screenshot({ type: "png" });
  } finally {
    await browser.close();
  }
}
