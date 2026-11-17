import 'server-only';

import { createHash } from 'node:crypto';
import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { textMatchRect } from './pdf-text-geometry.mjs';
import { measurementFontFamily, standardFontDataUrl } from './pdf-fonts.mjs';

const MAX_PAGES = 40;
const MAX_PAGE_PIXELS = 16_000_000;
const MAX_TOTAL_PIXELS = 80_000_000;
const RENDER_SCALE = 1.5;

function detectorsFor(text) {
  const matches = [];
  const rules = [
    {
      category: 'Contact',
      type: 'Email address',
      entity: 'EMAIL',
      pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    },
    {
      category: 'Contact',
      type: 'Phone number',
      entity: 'PHONE',
      pattern: /(?<![\w(])(?:\+\d{1,3}[ .()-]*)?(?:\(\d{1,4}\)[ .-]?|\d[ .()-]?){7,14}\d(?!\w)/g,
    },
    {
      category: 'Personal',
      type: 'Full name',
      entity: 'PERSON',
      labelPattern:
        /(?:full[ \t]+name|client[ \t]+name|patient[ \t]+name|recipient[ \t]+name)[ \t]*[:-]?[ \t]+/giu,
      valuePattern: /[\p{Lu}][\p{L}'’-]+(?:[ \t]+[\p{Lu}][\p{L}'’-]+){1,3}/uy,
    },
    {
      category: 'Contact',
      type: 'Postal address',
      entity: 'ADDRESS',
      pattern:
        /(?:^|\n)[ \t]*(?:postal[ \t]+address|home[ \t]+address|residential[ \t]+address|mailing[ \t]+address|address)[ \t]*[:-]?[ \t]+([^\r\n]{8,100})/giu,
      group: 1,
    },
    {
      category: 'Identifier',
      type: 'Client reference',
      entity: 'CLIENT_ID',
      labelPattern:
        /(?:client[ \t]+reference|client[ \t]+id|reference[ \t]+(?:number|no|id))[ \t]*[:-]?[ \t]+/giu,
      valuePattern: /[A-Z0-9][A-Z0-9-]{4,30}/uy,
      validate: (value) => /\d/.test(value),
    },
    {
      category: 'Identifier',
      type: 'Date of birth',
      entity: 'DATE',
      pattern:
        /(?:date[ \t]+of[ \t]+birth|birth[ \t]+date|dob)[ \t]*[:-]?[ \t]+((?:\d{4}[./-]\d{1,2}[./-]\d{1,2})|(?:\d{1,2}[./ -]\d{1,2}[./ -]\d{2,4})|(?:\d{1,2}[ \t]+[\p{L}]{3,15}[ \t]+\d{4})|(?:[\p{L}]{3,15}[ \t]+\d{1,2},?[ \t]+\d{4}))/giu,
      group: 1,
    },
  ];

  for (const rule of rules) {
    if (rule.labelPattern && rule.valuePattern) {
      for (const labelMatch of text.matchAll(rule.labelPattern)) {
        const valueStart = labelMatch.index + labelMatch[0].length;
        rule.valuePattern.lastIndex = valueStart;
        const valueMatch = rule.valuePattern.exec(text);
        const value = valueMatch?.[0];
        if (!value || value.length > 120 || (rule.validate && !rule.validate(value))) continue;
        matches.push({ start: valueStart, end: valueStart + value.length, value, ...rule });
      }
      continue;
    }
    for (const match of text.matchAll(rule.pattern)) {
      const value = rule.group ? match[rule.group] : match[0];
      if (!value || value.length > 120) continue;
      if (rule.entity === 'PHONE') {
        const digits = value.replace(/\D/g, '').length;
        if (digits < 9 || digits > 15) continue;
      }
      const index = rule.group ? match.index + match[0].indexOf(value) : match.index;
      matches.push({ start: index, end: index + value.length, value, ...rule });
    }
  }

  matches.sort((first, second) => first.start - second.start || second.end - first.end);
  const unique = [];
  for (const match of matches) {
    if (unique.some((existing) => match.start < existing.end && match.end > existing.start)) {
      continue;
    }
    unique.push(match);
  }
  return unique;
}

function rectForMatch(match, spans, viewport, context) {
  const rects = [];
  for (const span of spans) {
    const overlapStart = Math.max(match.start, span.start);
    const overlapEnd = Math.min(match.end, span.end);
    if (overlapStart >= overlapEnd || span.value.length === 0) continue;
    rects.push(
      textMatchRect(
        span.item,
        span.style,
        viewport,
        context,
        overlapStart - span.start,
        overlapEnd - span.start,
      ),
    );
  }
  if (!rects.length) return null;
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return {
    x: Math.max(0, left - 1),
    y: Math.max(0, top - 1),
    width: right - left + 2,
    height: bottom - top + 2,
  };
}

function createFinding(match, page, rect, mode, pageText) {
  const sourceAnchor = `${page}:${match.start}:${match.end}:${match.entity}:${match.value}`;
  const id = createHash('sha256').update(sourceAnchor).digest('hex').slice(0, 20);
  const existing = pageText.reviews[id];
  const replacement =
    existing?.replacement ||
    (mode === 'redaction'
      ? '[REDACTED]'
      : `[${match.entity}_${String(pageText.counters[match.entity]++).padStart(2, '0')}]`);

  return {
    id,
    category: match.category,
    type: match.type,
    value: match.value.trim(),
    replacement,
    draft: replacement,
    status: existing?.status || 'unselected',
    page,
    rect,
  };
}

export { detectorsFor };

function shouldInsertSpace(prev, item, text) {
  if (!text || text.endsWith('\n')) return '';
  if (prev?.hasEOL) return '\n';
  if (/\s$/.test(text) || /^\s/.test(item.str)) return '';
  if (prev) {
    const prevFont = Math.hypot(prev.item.transform[2], prev.item.transform[3]) || 10;
    const sameBaseline =
      Math.abs(prev.item.transform[1]) < 0.01 &&
      Math.abs(item.transform[1]) < 0.01 &&
      Math.abs(item.transform[5] - prev.item.transform[5]) < Math.max(2, prevFont * 0.5);
    const gap = item.transform[4] - (prev.item.transform[4] + (prev.item.width ?? 0));
    if (sameBaseline && gap >= -prevFont * 0.25 && gap < prevFont * 0.15) return '';
  }
  return ' ';
}

function wrapLines(context, text, maxWidth) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let current = '';
  const pushBroken = (word) => {
    let chunk = '';
    for (const ch of word) {
      if (chunk && context.measureText(chunk + ch).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk += ch;
      }
    }
    if (chunk) current = chunk;
  };
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) {
      lines.push(current);
      current = '';
    }
    if (context.measureText(word).width <= maxWidth) {
      current = word;
    } else {
      pushBroken(word);
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawAnonymisationText(context, replacement, x, y, rectWidth, rectHeight) {
  if (rectWidth <= 2 || rectHeight <= 2) return;
  const text = String(replacement).replace(/\s+/g, ' ').trim();
  const maxWidth = Math.max(1, rectWidth - 4);
  const maxHeight = Math.max(1, rectHeight - 2);
  let fontSize = Math.max(7, Math.min(rectHeight * 0.72, 16));
  let lines = [text];
  while (fontSize >= 6) {
    context.font = `${fontSize}px "${measurementFontFamily}"`;
    lines = wrapLines(context, text, maxWidth);
    if (lines.length * fontSize * 1.15 <= maxHeight || fontSize <= 6) break;
    fontSize = Math.max(6, fontSize - 1);
  }
  const lineHeight = fontSize * 1.15;
  const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
  const visible =
    maxLines === 1
      ? [text]
      : lines.length <= maxLines
        ? lines
        : [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')];
  const blockHeight = visible.length * lineHeight;
  const startY = y + Math.max(1, (rectHeight - blockHeight) / 2);
  context.save();
  context.font = `${fontSize}px "${measurementFontFamily}"`;
  context.fillStyle = '#374151';
  context.textBaseline = 'top';
  visible.forEach((line, index) => {
    context.fillText(line, x + 2, startY + index * lineHeight, maxWidth);
  });
  context.restore();
}

export async function extractDocument(source, mode, reviews, savePreview) {
  const bytes = new Uint8Array(source);
  const task = pdfjs.getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: false,
    standardFontDataUrl,
    verbosity: 0,
  });
  const document = await task.promise;
  try {
    if (document.numPages > MAX_PAGES) {
      throw new Error(
        `This PDF has ${document.numPages} pages. The current limit is ${MAX_PAGES}.`,
      );
    }

    const findings = [];
    const warnings = [];
    const pageText = {
      reviews,
      counters: { EMAIL: 1, PHONE: 1, PERSON: 1, ADDRESS: 1, CLIENT_ID: 1, DATE: 1 },
    };
    const pageSizes = [];
    let previewPixels = 0;
    let pageWithText = 0;
    const measureContext = createCanvas(1, 1).getContext('2d');

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const width = Math.ceil(viewport.width);
      const height = Math.ceil(viewport.height);
      previewPixels += width * height;
      if (width * height > MAX_PAGE_PIXELS || previewPixels > MAX_TOTAL_PIXELS) {
        throw new Error('This PDF has too many large pages to preview safely.');
      }
      const preview = createCanvas(width, height);
      const previewContext = preview.getContext('2d');
      previewContext.fillStyle = '#ffffff';
      previewContext.fillRect(0, 0, width, height);
      await page.render({ canvas: preview, canvasContext: previewContext, viewport }).promise;
      await savePreview(pageNumber, await preview.encode('png'));
      preview.width = 1;
      preview.height = 1;
      pageSizes.push({ width: viewport.width, height: viewport.height });
      const content = await page.getTextContent();
      const spans = [];
      let text = '';

      for (const item of content.items) {
        if (!('str' in item)) continue;
        // PDF.js can emit an empty item solely to mark a new line.
        if (!item.str) {
          if (item.hasEOL && text && !text.endsWith('\n')) text += '\n';
          continue;
        }
        text += shouldInsertSpace(spans.at(-1), item, text);
        const start = text.length;
        text += item.str;
        spans.push({
          value: item.str,
          start,
          end: text.length,
          hasEOL: item.hasEOL,
          item,
          style: content.styles[item.fontName],
        });
      }

      if (!text.trim()) {
        warnings.push(
          `Page ${pageNumber} has no selectable text and may contain unscanned information.`,
        );
        continue;
      }
      pageWithText += 1;
      for (const match of detectorsFor(text)) {
        const rect = rectForMatch(match, spans, viewport, measureContext);
        if (rect) findings.push(createFinding(match, pageNumber, rect, mode, pageText));
      }
    }

    if (!pageWithText) {
      throw new Error(
        'This PDF contains no selectable text. Scanned documents need OCR before analysis.',
      );
    }

    return { findings, warnings, pageCount: document.numPages, pageSizes };
  } finally {
    await task.destroy();
  }
}

export async function renderSanitisedDocument(source, mode, findings) {
  const bytes = new Uint8Array(source);
  const task = pdfjs.getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: false,
    standardFontDataUrl,
    verbosity: 0,
  });
  const document = await task.promise;
  try {
    if (document.numPages > MAX_PAGES) {
      throw new Error(
        `This PDF has ${document.numPages} pages. The current limit is ${MAX_PAGES}.`,
      );
    }

    let totalBasePixels = 0;
    const viewports = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const basePixels = Math.ceil(viewport.width) * Math.ceil(viewport.height);
      totalBasePixels += basePixels;
      if (basePixels > MAX_PAGE_PIXELS || totalBasePixels > MAX_TOTAL_PIXELS) {
        throw new Error('This PDF has too many large pages to export safely.');
      }
      viewports.push({ page, viewport });
    }

    const budgetScale = Math.min(
      RENDER_SCALE,
      Math.sqrt(MAX_TOTAL_PIXELS / Math.max(1, totalBasePixels)) * 0.999,
    );

    const pages = new Map();
    let totalPixels = 0;
    for (const finding of findings) {
      if (finding.status !== 'selected') continue;
      const list = pages.get(finding.page) || [];
      list.push(finding);
      pages.set(finding.page, list);
    }

    const output = await PDFDocument.create();
    for (let index = 0; index < viewports.length; index += 1) {
      const pageNumber = index + 1;
      const { page, viewport } = viewports[index];
      const scale = Math.min(
        budgetScale,
        Math.sqrt(MAX_PAGE_PIXELS / (viewport.width * viewport.height)),
      );
      const width = Math.max(1, Math.ceil(viewport.width * scale));
      const height = Math.max(1, Math.ceil(viewport.height * scale));
      totalPixels += width * height;
      if (width * height > MAX_PAGE_PIXELS || totalPixels > MAX_TOTAL_PIXELS) {
        throw new Error('This PDF has too many large pages to export safely.');
      }

      const canvas = createCanvas(width, height);
      const context = canvas.getContext('2d');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      await page.render({ canvas, canvasContext: context, viewport: page.getViewport({ scale }) })
        .promise;

      for (const finding of pages.get(pageNumber) || []) {
        const rect = finding.rect;
        const x = Math.max(0, rect.x * scale - 2);
        const y = Math.max(0, rect.y * scale - 2);
        const rectWidth = Math.min(width - x, rect.width * scale + 4);
        const rectHeight = Math.min(height - y, Math.max(rect.height * scale + 4, 10));
        context.fillStyle = mode === 'redaction' ? '#000000' : '#ffffff';
        context.fillRect(x, y, rectWidth, rectHeight);
        if (mode === 'anonymisation') {
          drawAnonymisationText(context, finding.replacement, x, y, rectWidth, rectHeight);
        }
      }

      const image = await output.embedPng(await canvas.encode('png'));
      const pdfPage = output.addPage([viewport.width, viewport.height]);
      pdfPage.drawImage(image, { x: 0, y: 0, width: viewport.width, height: viewport.height });
      canvas.width = 1;
      canvas.height = 1;
    }

    return output.save({ useObjectStreams: true });
  } finally {
    await task.destroy();
  }
}
