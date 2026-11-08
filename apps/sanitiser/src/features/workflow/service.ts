import 'server-only';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  getDatabase,
  getDatabasePath,
  getDataDirectory,
  MAX_PDF_BYTES,
  newId,
  safeFilename,
  createSession,
  purgeSessionFiles,
  getSessionDocument,
} from './data';
import type { Finding, FindingStatus, DocumentRow, JobRow, Mode } from './types';
import { requireSession } from './data';
import { jsonError, jsonSuccess, isResponse } from '../../lib/utils';
import { randomUUID } from 'node:crypto';
import { Worker } from 'node:worker_threads';

let worker: Worker | undefined;

function getWorker() {
  if (worker) return worker;

  const instance = new Worker(
    join(
      /* turbopackIgnore: true */ process.cwd(),
      'src',
      'server',
      'integrations',
      'pdf-worker.mjs',
    ),
    { execArgv: ['--conditions=react-server'] },
  );
  instance.on('error', (error) => {
    console.error(
      'Sanitiser PDF worker failed.',
      error instanceof Error ? error.message : 'The worker stopped unexpectedly.',
    );
    failWorkerJobs();
    worker = undefined;
  });
  instance.on('exit', (code) => {
    if (code !== 0) {
      console.error(`Sanitiser PDF worker exited with code ${code}.`);
      failWorkerJobs();
    }
    if (worker === instance) worker = undefined;
  });
  instance.postMessage({ type: 'initialize', databasePath: getDatabasePath() });
  worker = instance;
  return instance;
}

export function enqueueAnalysis(sessionId: string, document: DocumentRow, mode: Mode) {
  return enqueueJob(sessionId, document, 'analysis', { mode });
}

export function enqueueExport(
  sessionId: string,
  document: DocumentRow,
  mode: Mode,
  findings: unknown,
  revision: number,
) {
  return enqueueJob(sessionId, document, 'export', { mode, findings, revision });
}

function enqueueJob(
  sessionId: string,
  document: DocumentRow,
  kind: 'analysis' | 'export',
  input: Record<string, unknown>,
) {
  const db = getDatabase();
  const id = randomUUID();
  const now = Date.now();
  const inputJson = JSON.stringify({ ...input, filename: document.filename });
  db.prepare(
    'INSERT INTO jobs (id, session_id, document_id, kind, status, input_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(id, sessionId, document.id, kind, 'queued', inputJson, now, now);

  const queued = db
    .prepare("SELECT id FROM jobs WHERE status = 'queued' ORDER BY created_at")
    .all() as {
    id: string;
  }[];
  try {
    const instance = getWorker();
    for (const job of queued) instance.postMessage({ type: 'process', jobId: job.id });
  } catch (error) {
    db.prepare(
      "UPDATE jobs SET status = 'failed', error = ?, updated_at = ? WHERE id = ? AND status = 'queued'",
    ).run('The PDF worker could not be started. Please retry.', Date.now(), id);
    throw error;
  }

  return id;
}

function failWorkerJobs() {
  try {
    getDatabase()
      .prepare(
        "UPDATE jobs SET status = 'failed', error = ?, updated_at = ? WHERE status IN ('queued', 'processing')",
      )
      .run('The PDF worker stopped unexpectedly. Please retry.', Date.now());
  } catch (error) {
    console.error('Could not mark interrupted sanitiser jobs as failed.', error);
  }
}

export async function createWorkflowSession(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Choose an anonymisation or redaction mode.', 400);
  }

  const mode = (body as { mode?: unknown })?.mode;
  if (mode !== 'anonymisation' && mode !== 'redaction') {
    return jsonError('Choose an anonymisation or redaction mode.', 400);
  }

  try {
    const session = createSession(mode);
    return jsonSuccess(session, 201);
  } catch {
    return jsonError('A session could not be created. Please try again.', 503);
  }
}

export async function deleteWorkflowSession(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;
  purgeSessionFiles(session.id);
  getDatabase().prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
  return jsonSuccess({ deleted: true });
}

export async function analyseDocument(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;
  const document = getSessionDocument(session);
  if (isResponse(document)) return document;
  const db = getDatabase();
  const active = db
    .prepare(
      "SELECT id FROM jobs WHERE session_id = ? AND kind = 'analysis' AND status IN ('queued', 'processing')",
    )
    .get(session.id);
  if (active) return jsonSuccess({ jobId: active.id, status: 'processing' }, 202);

  try {
    const jobId = enqueueAnalysis(session.id, document, session.mode);
    return jsonSuccess({ jobId, status: 'queued' }, 202);
  } catch {
    return jsonError('The analysis could not be started. Please try again.', 503);
  }
}

export async function approveReview(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;
  const document = getSessionDocument(session);
  if (isResponse(document)) return document;

  let body: { confirmed?: unknown; revision?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError('Confirm the review before creating a sanitised PDF.', 400);
  }
  if (body.confirmed !== true || body.revision !== session.revision) {
    return jsonError('Review the current findings and confirm them before continuing.', 409);
  }
  const db = getDatabase();
  const latest = db
    .prepare(
      "SELECT * FROM jobs WHERE session_id = ? AND document_id = ? AND kind = 'analysis' AND status = 'completed' ORDER BY created_at DESC LIMIT 1",
    )
    .get(session.id, document.id) as { result_json: string | null } | undefined;
  if (!latest?.result_json)
    return jsonError('Wait for the document analysis to finish before approving it.', 409);

  if (session.approved_revision === session.revision) {
    const previousJobs = db
      .prepare(
        "SELECT * FROM jobs WHERE session_id = ? AND document_id = ? AND kind = 'export' ORDER BY created_at DESC",
      )
      .all(session.id, document.id) as JobRow[];
    const previous = previousJobs.find((job) => {
      try {
        return JSON.parse(job.input_json).revision === session.revision;
      } catch {
        return false;
      }
    });
    if (previous && previous.status !== 'failed') {
      return jsonSuccess({ jobId: previous.id, status: previous.status }, 202);
    }
    db.prepare('UPDATE sessions SET approved_revision = NULL WHERE id = ? AND revision = ?').run(
      session.id,
      session.revision,
    );
  }

  const analysis = JSON.parse(latest.result_json) as { findings: Array<{ id: string }> };
  const reviews = JSON.parse(session.review_json) as Record<
    string,
    { replacement: string; status: string }
  >;
  const findings = analysis.findings.map((finding) => {
    const review = reviews[finding.id];
    return review
      ? { ...finding, replacement: review.replacement, status: review.status }
      : finding;
  });
  const applyApproval = db.prepare(
    'UPDATE sessions SET approved_revision = ? WHERE id = ? AND revision = ? AND approved_revision IS NULL',
  );
  const saved = applyApproval.run(session.revision, session.id, session.revision);
  if (saved.changes !== 1)
    return jsonError('This review has already been approved or changed.', 409);

  try {
    const jobId = enqueueExport(
      session.id,
      document as DocumentRow,
      session.mode,
      findings,
      session.revision,
    );
    return jsonSuccess({ jobId, status: 'queued' }, 202);
  } catch {
    db.prepare(
      'UPDATE sessions SET approved_revision = NULL WHERE id = ? AND approved_revision = ?',
    ).run(session.id, session.revision);
    return jsonError('The PDF export could not be started. Please try again.', 503);
  }
}

class UploadTooLargeError extends Error {}

async function readPdfBody(request: Request) {
  if (!request.body) return Buffer.alloc(0);
  const reader = request.body.getReader();
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_PDF_BYTES) {
        await reader.cancel();
        throw new UploadTooLargeError();
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export async function uploadPdf(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_PDF_BYTES) {
    return jsonError('This PDF is larger than 20 MB. Please choose a smaller document.', 413);
  }

  const db = getDatabase();
  if (session.document_id)
    return jsonError('This session already has a PDF. Start a new session to replace it.', 409);

  let filename: string;
  try {
    filename = decodeURIComponent(request.headers.get('x-file-name') || '');
  } catch {
    return jsonError('The upload filename is invalid.', 400);
  }
  if (
    !filename ||
    !/\.pdf$/i.test(filename) ||
    request.headers.get('content-type') !== 'application/pdf'
  ) {
    return jsonError('Please choose a PDF document (.pdf).', 415);
  }

  let bytes: Buffer;
  try {
    bytes = await readPdfBody(request);
  } catch (error) {
    if (error instanceof UploadTooLargeError) {
      return jsonError('This PDF is larger than 20 MB. Please choose a smaller document.', 413);
    }
    return jsonError('This file could not be read. Please choose the PDF again.', 400);
  }
  if (!bytes.length) {
    return jsonError('Choose a PDF document to upload.', 400);
  }
  if (bytes.length > MAX_PDF_BYTES) {
    return jsonError('This PDF is larger than 20 MB. Please choose a smaller document.', 413);
  }
  if (bytes.length < 8 || bytes.subarray(0, 5).toString('ascii') !== '%PDF-') {
    return jsonError(
      'This file does not appear to be a PDF. Please choose a valid PDF document.',
      415,
    );
  }

  const documentId = newId();
  const safeName = safeFilename(filename);
  const sessionDirectory = join(getDataDirectory(), 'files', session.id, documentId);
  const sourcePath = join(sessionDirectory, 'source.pdf');
  try {
    await mkdir(sessionDirectory, { recursive: true, mode: 0o700 });
    await writeFile(sourcePath, bytes, { mode: 0o600, flag: 'wx' });
    const document: DocumentRow = {
      id: documentId,
      session_id: session.id,
      filename: safeName,
      size: bytes.length,
      source_path: sourcePath,
    };
    const insertDocument = db.prepare(
      'INSERT INTO documents (id, session_id, filename, size, source_path) VALUES (?, ?, ?, ?, ?)',
    );
    db.exec('BEGIN IMMEDIATE');
    try {
      insertDocument.run(
        document.id,
        document.session_id,
        document.filename,
        document.size,
        document.source_path,
      );
      db.prepare(
        'UPDATE sessions SET document_id = ?, review_json = ?, revision = 0, approved_revision = NULL WHERE id = ?',
      ).run(document.id, '{}', session.id);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return jsonSuccess({ documentId, filename, size: bytes.length }, 201);
  } catch {
    await rm(sessionDirectory, { recursive: true, force: true }).catch(() => undefined);
    return jsonError('The PDF could not be saved. Please try again.', 503);
  }
}

export async function removeDocument(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;
  const db = getDatabase();
  if (session.document_id) {
    const activeJob = db
      .prepare(
        "SELECT id FROM jobs WHERE document_id = ? AND status IN ('queued', 'processing') LIMIT 1",
      )
      .get(session.document_id);
    if (activeJob)
      return jsonError('Wait for PDF processing to finish before removing this document.', 409);
    const document = db
      .prepare('SELECT source_path FROM documents WHERE id = ? AND session_id = ?')
      .get(session.document_id, session.id) as { source_path: string } | undefined;
    if (document) await rm(dirname(document.source_path), { recursive: true, force: true });
    db.prepare('DELETE FROM documents WHERE id = ? AND session_id = ?').run(
      session.document_id,
      session.id,
    );
  }
  db.prepare(
    'UPDATE sessions SET document_id = NULL, review_json = ?, revision = 0, approved_revision = NULL WHERE id = ?',
  ).run('{}', session.id);
  return jsonSuccess({ deleted: true });
}

const statuses = new Set<FindingStatus>(['selected', 'unselected', 'excluded']);

export async function updateReview(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;

  let body: { revision?: unknown; findings?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError('Review changes could not be read.', 400);
  }
  if (body.revision !== session.revision || !Array.isArray(body.findings)) {
    return jsonError('The review changed. Rescan the document before saving.', 409);
  }

  const db = getDatabase();
  const latest = db
    .prepare(
      "SELECT * FROM jobs WHERE session_id = ? AND document_id = ? AND kind = 'analysis' AND status = 'completed' ORDER BY created_at DESC LIMIT 1",
    )
    .get(session.id, session.document_id) as { result_json: string | null } | undefined;
  if (!latest?.result_json)
    return jsonError('Wait for the document analysis to finish before saving.', 409);

  const result = JSON.parse(latest.result_json) as { findings: Finding[] };
  if (body.findings.length !== result.findings.length)
    return jsonError('The findings changed. Rescan the document before saving.', 409);
  const provided = new Map<string, { id: string; replacement: string; status: FindingStatus }>();
  for (const item of body.findings) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.id !== 'string' ||
      typeof item.replacement !== 'string' ||
      item.replacement.trim().length === 0 ||
      item.replacement.length > 120 ||
      !statuses.has(item.status as FindingStatus)
    ) {
      return jsonError('Each finding needs a saved value and review status.', 400);
    }
    if (provided.has(item.id)) return jsonError('A finding was submitted more than once.', 400);
    provided.set(item.id, {
      id: item.id,
      replacement: item.replacement,
      status: item.status as FindingStatus,
    });
  }

  const reviews: Record<string, { replacement: string; status: FindingStatus }> = {};
  for (const finding of result.findings) {
    const value = provided.get(finding.id);
    if (!value) return jsonError('A finding changed. Rescan the document before saving.', 409);
    reviews[finding.id] = {
      replacement: value.replacement.trim(),
      status: value.status as FindingStatus,
    };
  }

  const update = db.prepare(
    'UPDATE sessions SET review_json = ?, revision = revision + 1, approved_revision = NULL WHERE id = ? AND revision = ? AND approved_revision IS NULL',
  );
  const applied = update.run(JSON.stringify(reviews), session.id, session.revision);
  if (applied.changes !== 1)
    return jsonError(
      'The review changed or was approved. Refresh the findings before saving.',
      409,
    );
  return jsonSuccess({ revision: session.revision + 1 });
}
