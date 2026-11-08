import { expect, it, vi } from 'vitest';
import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { extractDocument, renderSanitisedDocument } from './pdf-engine.mjs';

vi.mock('server-only', () => ({}));

it('keeps table findings on their own rows and covers a phone inside a longer text span', async () => {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([600, 400]);
  const rows = [
    ['Email address', 'avery.reyes@example.test'],
    ['Phone number', '+63 917 555 0142'],
    ['Mailing address', 'Unit 8B, 47 Sample Street, Makati City 1200'],
    ['Emergency contact', 'Jordan Lee / +63 905 555 0184'],
  ];
  rows.forEach(([label, value], index) => {
    const y = 340 - index * 30;
    page.drawText(label, { x: 30, y, size: 10, font });
    page.drawText(value, { x: 200, y, size: 10, font });
  });
  const source = await pdf.save();
  const analysis = await extractDocument(source, 'redaction', {}, async () => {});
  expect(analysis.findings.map((finding: { value: string }) => finding.value)).toEqual([
    'avery.reyes@example.test',
    '+63 917 555 0142',
    'Unit 8B, 47 Sample Street, Makati City 1200',
    '+63 905 555 0184',
  ]);
  const phone = analysis.findings[3];
  const expectedLeft = 200 + font.widthOfTextAtSize('Jordan Lee / ', 10);
  const expectedWidth = font.widthOfTextAtSize(phone.value, 10);
  expect(Math.abs(phone.rect.x - (expectedLeft - 1))).toBeLessThan(1);
  expect(Math.abs(phone.rect.width - (expectedWidth + 2))).toBeLessThan(1);
  for (const finding of analysis.findings) expect(finding.rect.height).toBeLessThan(15);

  const output = await renderSanitisedDocument(source, 'redaction', [
    { ...phone, status: 'selected' },
  ]);
  const task = getDocument({ data: new Uint8Array(output), verbosity: 0 });
  try {
    const document = await task.promise;
    const exportedPage = await document.getPage(1);
    const canvas = createCanvas(600, 400);
    const context = canvas.getContext('2d');
    await exportedPage.render({
      canvas,
      canvasContext: context,
      viewport: exportedPage.getViewport({ scale: 1 }),
    } as unknown as Parameters<typeof exportedPage.render>[0]).promise;
    const pixels = context.getImageData(
      Math.ceil(expectedLeft),
      143,
      Math.floor(expectedWidth),
      5,
    ).data;
    for (let i = 0; i < pixels.length; i += 4) {
      expect(Math.max(pixels[i], pixels[i + 1], pixels[i + 2])).toBeLessThan(16);
    }
    // The contact's name is outside the selected phone rectangle.
    const untouched = context.getImageData(200, 143, 40, 5).data;
    expect(
      [...untouched].filter((value, index) => index % 4 !== 3 && value > 240).length,
    ).toBeGreaterThan(100);
  } finally {
    await task.destroy();
  }
});
