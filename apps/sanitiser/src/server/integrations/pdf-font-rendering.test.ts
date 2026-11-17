import { afterEach, expect, it, vi } from 'vitest';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { extractDocument, renderSanitisedDocument } from './pdf-engine.mjs';

vi.mock('server-only', () => ({}));
afterEach(() => vi.restoreAllMocks());

it('keeps standard-font text in previews and exports when canvas font drawing is unavailable', async () => {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  pdf.addPage([300, 200]).drawText('Email: person@example.com', {
    x: 20,
    y: 100,
    size: 16,
    font,
  });
  const source = await pdf.save();
  const canvas = createCanvas(300, 200);
  const context = canvas.getContext('2d');
  // System-font text uses fillText; bundled fonts can render glyph outlines.
  const systemText = vi
    .spyOn(Object.getPrototypeOf(context), 'fillText')
    .mockImplementation(() => {});

  function expectVisibleText() {
    const pixels = context.getImageData(0, 0, 300, 200).data;
    let darkPixels = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 0 && Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) < 128)
        darkPixels++;
    }
    expect(darkPixels).toBeGreaterThan(200);
  }

  let previews = 0;
  const analysis = await extractDocument(
    source,
    'redaction',
    {},
    async (_page: number, png: Uint8Array) => {
      context.drawImage(await loadImage(png), 0, 0, 300, 200);
      expectVisibleText();
      previews++;
    },
  );
  expect(previews).toBe(1);
  expect(analysis.findings).toHaveLength(1);
  expect(analysis.findings[0].replacement).toBe('[REDACTED]');

  const output = await renderSanitisedDocument(source, 'redaction', []);
  const task = getDocument({ data: new Uint8Array(output), verbosity: 0 });
  try {
    const document = await task.promise;
    const page = await document.getPage(1);
    // PDF.js types describe browser canvases; its Node renderer accepts napi canvases.
    await page.render({
      canvas,
      canvasContext: context,
      viewport: page.getViewport({ scale: 1 }),
    } as unknown as Parameters<typeof page.render>[0]).promise;
    expectVisibleText();
  } finally {
    await task.destroy();
  }
  expect(systemText).not.toHaveBeenCalled();
});
