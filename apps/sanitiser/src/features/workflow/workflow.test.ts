import { afterAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_noStore: vi.fn() }));
vi.mock('node:worker_threads', () => ({
  Worker: class {
    on() {}
    postMessage() {}
  },
}));

import {
  createSessionAction,
  deleteSessionAction,
  analyseAction,
  reviewAction,
  approvalAction,
  jobAction,
} from './actions';
import { getDatabase, getDatabasePath } from './data';
import { uploadPdf } from './service';
import { createSamplePdf } from '../../lib/utils';
import type { AnalysisResult, JobResult } from './types';
import { PDFDocument } from 'pdf-lib';
import type { ActionResult } from './types';

const directory = mkdtempSync(join(tmpdir(), 'sanitiser-architecture-'));
const previousDirectory = process.env.SANITISER_DATA_DIR;
process.env.SANITISER_DATA_DIR = directory;

afterAll(() => {
  getDatabase().close();
  if (previousDirectory === undefined) delete process.env.SANITISER_DATA_DIR;
  else process.env.SANITISER_DATA_DIR = previousDirectory;
  if (dirname(directory) !== tmpdir()) throw new Error('Unexpected test directory.');
  rmSync(directory, { recursive: true, force: true });
});

function data<T>(result: ActionResult): T {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.data as T;
}

it('rejects malformed action input before accessing a session', async () => {
  expect(await createSessionAction({ mode: 'unknown' })).toMatchObject({ ok: false, status: 400 });
  expect(await reviewAction(null)).toMatchObject({ ok: false, status: 400 });
  expect(await approvalAction({ confirmed: false })).toMatchObject({ ok: false, status: 400 });
});

describe.each(['anonymisation', 'redaction'] as const)('%s session', (mode) => {
  it('checks ownership, review revisions, explicit approval, and superseded exports', async () => {
    const session = data<{ id: string; token: string }>(await createSessionAction({ mode }));
    const other = data<{ id: string; token: string }>(await createSessionAction({ mode }));
    const credentials = { sessionId: session.id, token: session.token };
    expect(await deleteSessionAction({ sessionId: session.id, token: other.token })).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(await analyseAction(credentials)).toMatchObject({ ok: false, status: 409 });

    const db = getDatabase();
    const documentId = randomUUID();
    const analysisId = randomUUID();
    db.prepare(
      'INSERT INTO documents (id, session_id, filename, size, source_path) VALUES (?, ?, ?, ?, ?)',
    ).run(documentId, session.id, 'sample.pdf', 100, join(directory, 'source.pdf'));
    db.prepare('UPDATE sessions SET document_id = ? WHERE id = ?').run(documentId, session.id);
    const finding = { id: 'email', replacement: '[EMAIL_01]', status: 'selected' };
    db.prepare(
      'INSERT INTO jobs (id, session_id, document_id, kind, status, input_json, result_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(
      analysisId,
      session.id,
      documentId,
      'analysis',
      'completed',
      '{}',
      JSON.stringify({ findings: [finding] }),
      Date.now(),
      Date.now(),
    );

    expect(await approvalAction({ ...credentials, revision: 0, confirmed: false })).toMatchObject({
      ok: false,
      status: 400,
    });
    expect(
      await reviewAction({ ...credentials, revision: 0, findings: [finding, finding] }),
    ).toMatchObject({ ok: false, status: 409 });
    expect(
      data<{ revision: number }>(
        await reviewAction({ ...credentials, revision: 0, findings: [finding] }),
      ).revision,
    ).toBe(1);
    expect(await approvalAction({ ...credentials, revision: 0, confirmed: true })).toMatchObject({
      ok: false,
      status: 409,
    });
    const exported = data<{ jobId: string }>(
      await approvalAction({ ...credentials, revision: 1, confirmed: true }),
    );
    expect(
      data<{ jobId: string }>(
        await approvalAction({ ...credentials, revision: 1, confirmed: true }),
      ).jobId,
    ).toBe(exported.jobId);
    expect(await reviewAction({ ...credentials, revision: 1, findings: [finding] })).toMatchObject({
      ok: false,
      status: 409,
    });
    expect(
      await jobAction({ ...credentials, token: other.token, jobId: exported.jobId }),
    ).toMatchObject({ ok: false, status: 401 });
    db.prepare(
      'UPDATE sessions SET revision = revision + 1, approved_revision = NULL WHERE id = ?',
    ).run(session.id);
    expect(await jobAction({ ...credentials, jobId: exported.jobId })).toMatchObject({
      ok: false,
      status: 409,
    });
    expect(await deleteSessionAction(credentials)).toMatchObject({ ok: true });
    expect(await deleteSessionAction(credentials)).toMatchObject({ ok: false, status: 401 });
    expect(await deleteSessionAction({ sessionId: other.id, token: other.token })).toMatchObject({
      ok: true,
    });
  });
});

it('runs analysis and exports through the standalone PDF worker in both modes', async () => {
  const { Worker } =
    await vi.importActual<typeof import('node:worker_threads')>('node:worker_threads');
  const worker = new Worker(
    fileURLToPath(new URL('../../server/integrations/pdf-worker.mjs', import.meta.url)),
    {
      execArgv: ['--conditions=react-server'],
    },
  );
  let workerError: Error | undefined;
  worker.on('error', (error) => {
    workerError = error instanceof Error ? error : new Error(String(error));
  });
  worker.postMessage({ type: 'initialize', databasePath: getDatabasePath() });
  async function waitForJob(credentials: { sessionId: string; token: string }, jobId: string) {
    worker.postMessage({ type: 'process', jobId });
    for (let attempt = 0; attempt < 200; attempt++) {
      if (workerError) throw workerError;
      const result = data<JobResult>(await jobAction({ ...credentials, jobId }));
      if (result.status === 'completed') return result;
      if (result.status === 'failed') throw new Error(result.error ?? 'PDF worker failed.');
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('PDF worker timed out.');
  }
  try {
    for (const mode of ['anonymisation', 'redaction'] as const) {
      const session = data<{ id: string; token: string }>(await createSessionAction({ mode }));
      const credentials = { sessionId: session.id, token: session.token };
      const file = createSamplePdf();
      const uploaded = await uploadPdf(
        new Request('http://localhost/documents', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.token}`,
            'Content-Type': 'application/pdf',
            'X-File-Name': file.name,
          },
          body: file,
        }),
        { params: Promise.resolve({ sessionId: session.id }) },
      );
      expect(uploaded.status).toBe(201);
      const analysis = data<{ jobId: string }>(await analyseAction(credentials));
      const result = (await waitForJob(credentials, analysis.jobId)) as AnalysisResult;
      expect(result.findings.length).toBeGreaterThanOrEqual(4);
      expect(result.pageCount).toBe(1);
      const email = result.findings.find((finding) =>
        finding.value.includes('amelia.bennett@example.com'),
      );
      expect(email).toBeDefined();
      // The sample email baseline is at PDF y=506 on an 842-point page.
      // Its box must cover the text above that baseline, not the space below it.
      expect(email!.rect.y).toBeLessThan(336);
      expect(email!.rect.y + email!.rect.height).toBeGreaterThan(336);
      const review = data<{ revision: number }>(
        await reviewAction({
          ...credentials,
          revision: result.revision,
          findings: result.findings,
        }),
      );
      const exported = data<{ jobId: string }>(
        await approvalAction({ ...credentials, revision: review.revision, confirmed: true }),
      );
      await waitForJob(credentials, exported.jobId);
      const row = getDatabase()
        .prepare('SELECT result_json FROM jobs WHERE id = ?')
        .get(exported.jobId) as { result_json: string };
      const { outputPath } = JSON.parse(row.result_json);
      const pdf = await PDFDocument.load(await readFile(outputPath));
      expect(pdf.getPageCount()).toBe(1);
      expect(await deleteSessionAction(credentials)).toMatchObject({ ok: true });
    }
  } finally {
    await worker.terminate();
  }
}, 30_000);
