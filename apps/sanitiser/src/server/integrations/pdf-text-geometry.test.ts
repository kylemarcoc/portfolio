import { describe, expect, it } from 'vitest';
import { createCanvas } from '@napi-rs/canvas';
import { degrees, PDFDocument, StandardFonts } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { textMatchRect } from './pdf-text-geometry.mjs';

describe('PDF finding coordinates', () => {
  it.each([0, 90, 180, 270])(
    'covers a proportional-font match above its baseline on a page rotated %i degrees',
    async (rotation) => {
      const pdf = await PDFDocument.create();
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const page = pdf.addPage([612, 792]);
      page.setCropBox(20, 30, 550, 700);
      page.setRotation(degrees(rotation));
      const prefix = 'WWW iii Email: ';
      const value = 'amelia.bennett@example.com';
      page.drawText(prefix + value, { x: 60, y: 600, size: 16, font });
      const task = getDocument({ data: await pdf.save(), useSystemFonts: true, verbosity: 0 });
      const document = await task.promise;
      try {
        const sourcePage = await document.getPage(1);
        const viewport = sourcePage.getViewport({ scale: 1 });
        const content = await sourcePage.getTextContent();
        const item = content.items.find((entry) => 'str' in entry && entry.str.includes(value));
        if (!item || !('str' in item)) throw new Error('Missing test text.');
        const start = item.str.indexOf(value);
        const rect = textMatchRect(
          item,
          content.styles[item.fontName],
          viewport,
          createCanvas(1, 1).getContext('2d'),
          start,
          start + value.length,
        );
        const left = 60 + font.widthOfTextAtSize(prefix, 16);
        const right = left + font.widthOfTextAtSize(value, 16);
        // Helvetica's ascent/descent, independent of the implementation under test.
        const corners = [
          viewport.convertToViewportPoint(left, 600 + 16 * 0.718),
          viewport.convertToViewportPoint(right, 600 + 16 * 0.718),
          viewport.convertToViewportPoint(left, 600 - 16 * 0.207),
          viewport.convertToViewportPoint(right, 600 - 16 * 0.207),
        ];
        const expectedLeft = Math.min(...corners.map(([x]) => x));
        const expectedTop = Math.min(...corners.map(([, y]) => y));
        const expectedRight = Math.max(...corners.map(([x]) => x));
        const expectedBottom = Math.max(...corners.map(([, y]) => y));
        expect(Math.abs(rect.x - expectedLeft)).toBeLessThan(2);
        expect(Math.abs(rect.y - expectedTop)).toBeLessThan(2);
        expect(Math.abs(rect.x + rect.width - expectedRight)).toBeLessThan(2);
        expect(Math.abs(rect.y + rect.height - expectedBottom)).toBeLessThan(2);
      } finally {
        await task.destroy();
      }
    },
  );
});
