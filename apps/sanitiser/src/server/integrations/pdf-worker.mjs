// The worker is launched with the react-server condition to enforce this boundary.
import 'server-only';

import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parentPort } from 'node:worker_threads';
import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { DatabaseSync } from 'node:sqlite';

const MAX_PAGES = 40;
const MAX_PAGE_PIXELS = 16_000_000;
const MAX_TOTAL_PIXELS = 80_000_000;
const RENDER_SCALE = 1.5;

let db;
let activeJob = false;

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
      pattern: /(?<![\w])(?:\+\d{1,3}[ .()-]?)?(?:\d[ .()-]?){8,14}\d(?!\w)/g,
    },
    {
      category: 'Personal',
      type: 'Full name',
      entity: 'PERSON',
      pattern:
        /(?:full\s+name|client\s+name|patient\s+name|recipient\s+name)\s*[:-]?\s+([\p{Lu}][\p{L}'’-]+(?:\s+[\p{Lu}][\p{L}'’-]+){1,3})/giu,
      group: 1,
    },
    {
      category: 'Contact',
      type: 'Postal address',
      entity: 'ADDRESS',
      pattern:
        /(?:postal\s+address|home\s+address|residential\s+address|address)\s*[:-]?\s+([^\r\n]{8,100})/giu,
      group: 1,
    },
    {
      category: 'Identifier',
      type: 'Date of birth',
      entity: 'DATE',
      pattern:
        /(?:date\s+of\s+birth|birth\s+date|dob)\s*[:-]?\s+((?:\d{1,2}[./ -]\d{1,2}[./ -]\d{2,4})|(?:\d{1,2}\s+[\p{L}]+\s+\d{4}))/giu,
      group: 1,
    },
  ];

  for (const rule of rules) {
    for (const match of text.matchAll(rule.pattern)) {
      const value = rule.group ? match[rule.group] : match[0];
      if (!value || value.length > 120) continue;
      if (rule.entity === 'PHONE' && value.replace(/\D/g, '').length < 9) continue;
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

function rectForMatch(match, spans) {
  const rects = [];
  for (const span of spans) {
    const overlapStart = Math.max(match.start, span.start);
    const overlapEnd = Math.min(match.end, span.end);
    if (overlapStart >= overlapEnd || span.value.length === 0) continue;
    const portionStart = (overlapStart - span.start) / span.value.length;
    const portionEnd = (overlapEnd - span.start) / span.value.length;
    rects.push({
      x: span.rect.x + portionStart * span.rect.width,
      y: span.rect.y,
      width: (portionEnd - portionStart) * span.rect.width,
      height: span.rect.height,
    });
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

function storedReviews(sessionId) {
  const session = db.prepare('SELECT review_json FROM sessions WHERE id = ?').get(sessionId);
  return JSON.parse(session?.review_json || '{}');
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

async function extractDocument(path, mode, sessionId) {
  const bytes = new Uint8Array(await readFile(path));
  const task = pdfjs.getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: true,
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
    const reviews = storedReviews(sessionId);
    const pageText = { reviews, counters: { EMAIL: 1, PHONE: 1, PERSON: 1, ADDRESS: 1, DATE: 1 } };
    const pageSizes = [];
    let previewPixels = 0;
    let pageWithText = 0;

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
      await writeFile(join(dirname(path), `page-${pageNumber}.png`), await preview.encode('png'), {
        mode: 0o600,
      });
      preview.width = 1;
      preview.height = 1;
      pageSizes.push({ width: viewport.width, height: viewport.height });
      const content = await page.getTextContent();
      const spans = [];
      let text = '';

      for (const item of content.items) {
        if (!('str' in item) || !item.str) continue;
        if (text) text += spans.at(-1)?.hasEOL ? '\n' : ' ';
        const start = text.length;
        text += item.str;
        const rect = [
          ...viewport.convertToViewportPoint(item.transform[4], item.transform[5] - item.height),
          ...viewport.convertToViewportPoint(item.transform[4] + item.width, item.transform[5]),
        ];
        spans.push({
          value: item.str,
          start,
          end: text.length,
          hasEOL: item.hasEOL,
          rect: {
            x: Math.min(rect[0], rect[2]),
            y: Math.min(rect[1], rect[3]),
            width: Math.max(1, Math.abs(rect[2] - rect[0])),
            height: Math.max(1, Math.abs(rect[3] - rect[1])),
          },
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
        const rect = rectForMatch(match, spans);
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

async function renderSanitisedDocument(path, outputPath, mode, findings) {
  const bytes = new Uint8Array(await readFile(path));
  const task = pdfjs.getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: true,
    verbosity: 0,
  });
  const document = await task.promise;
  try {
    if (document.numPages > MAX_PAGES) {
      throw new Error(
        `This PDF has ${document.numPages} pages. The current limit is ${MAX_PAGES}.`,
      );
    }

    const pages = new Map();
    let totalPixels = 0;
    for (const finding of findings) {
      if (finding.status !== 'selected') continue;
      const list = pages.get(finding.page) || [];
      list.push(finding);
      pages.set(finding.page, list);
    }

    const output = await PDFDocument.create();
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const scale = Math.min(
        RENDER_SCALE,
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
          const fontSize = Math.max(7, Math.min(rectHeight * 0.72, 18));
          context.font = `${fontSize}px sans-serif`;
          context.fillStyle = '#374151';
          context.fillText(finding.replacement, x + 1, y + fontSize, rectWidth - 2);
        }
      }

      const image = await output.embedPng(await canvas.encode('png'));
      const pdfPage = output.addPage([viewport.width, viewport.height]);
      pdfPage.drawImage(image, { x: 0, y: 0, width: viewport.width, height: viewport.height });
      canvas.width = 1;
      canvas.height = 1;
    }

    await mkdir(dirname(outputPath), { recursive: true, mode: 0o700 });
    await writeFile(outputPath, await output.save({ useObjectStreams: true }));
  } finally {
    await task.destroy();
  }
}

async function runJob(job) {
  const input = JSON.parse(job.input_json);
  const dbRow = db.prepare('SELECT source_path FROM documents WHERE id = ?').get(job.document_id);
  if (!dbRow) throw new Error('The uploaded document has expired. Start a new session.');

  if (job.kind === 'analysis') {
    const result = await extractDocument(dbRow.source_path, input.mode, job.session_id);
    const stillAvailable = db
      .prepare('SELECT id FROM documents WHERE id = ? AND session_id = ?')
      .get(job.document_id, job.session_id);
    if (!stillAvailable) {
      await rm(dirname(dbRow.source_path), { recursive: true, force: true });
      throw new Error('This document session expired during analysis. Start a new session.');
    }
    db.prepare(
      'UPDATE sessions SET revision = revision + 1, approved_revision = NULL WHERE id = ?',
    ).run(job.session_id);
    db.prepare('UPDATE jobs SET result_json = ? WHERE id = ?').run(JSON.stringify(result), job.id);
    return;
  }

  const outputPath = join(dirname(dbRow.source_path), `${job.id}.sanitised.pdf`);
  await renderSanitisedDocument(dbRow.source_path, outputPath, input.mode, input.findings);
  const stillAvailable = db
    .prepare('SELECT id FROM documents WHERE id = ? AND session_id = ?')
    .get(job.document_id, job.session_id);
  if (!stillAvailable) {
    await rm(dirname(dbRow.source_path), { recursive: true, force: true });
    throw new Error('This document session expired during export. Start a new session.');
  }
  const result = {
    outputPath,
    filename: `sanitised-${input.filename}`,
    receiptId: job.id,
    revision: input.revision,
  };
  db.prepare('UPDATE jobs SET result_json = ? WHERE id = ?').run(JSON.stringify(result), job.id);
}

async function processJob(jobId) {
  if (!db || activeJob) return;
  const job = db.prepare("SELECT * FROM jobs WHERE id = ? AND status = 'queued'").get(jobId);
  if (!job) return;
  activeJob = true;
  db.prepare(
    "UPDATE jobs SET status = 'processing', error = NULL, updated_at = ? WHERE id = ?",
  ).run(Date.now(), jobId);
  try {
    await runJob(job);
    db.prepare("UPDATE jobs SET status = 'completed', updated_at = ? WHERE id = ?").run(
      Date.now(),
      jobId,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'PDF processing failed.';
    db.prepare("UPDATE jobs SET status = 'failed', error = ?, updated_at = ? WHERE id = ?").run(
      message.slice(0, 500),
      Date.now(),
      jobId,
    );
    const jobRow = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
    if (jobRow?.kind === 'export') {
      const source = db
        .prepare('SELECT source_path FROM documents WHERE id = ?')
        .get(jobRow.document_id);
      if (source)
        await rm(join(dirname(source.source_path), `${jobId}.sanitised.pdf`), { force: true });
    }
  } finally {
    activeJob = false;
    const next = db
      .prepare("SELECT id FROM jobs WHERE status = 'queued' ORDER BY created_at LIMIT 1")
      .get();
    if (next) void processJob(next.id);
  }
}

parentPort.on('message', (message) => {
  if (message.type === 'initialize') {
    db = new DatabaseSync(message.databasePath);
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    db.prepare("UPDATE jobs SET status = 'queued', updated_at = ? WHERE status = 'processing'").run(
      Date.now(),
    );
    const queued = db
      .prepare("SELECT id FROM jobs WHERE status = 'queued' ORDER BY created_at")
      .all();
    for (const job of queued) void processJob(job.id);
  } else if (message.type === 'process') {
    void processJob(message.jobId);
  }
});
