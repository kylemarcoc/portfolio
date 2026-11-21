import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PDFDocument, StandardFonts } from 'pdf-lib';

const state = vi.hoisted(() => ({
  db: undefined as unknown as import('@electric-sql/pglite').PGlite,
  files: new Map<string, Blob>(),
  send: vi.fn(async (_event: unknown) => ({ ids: ['event'] })),
  sign: vi.fn(),
  signUploadError: false,
  listErrorPrefix: '',
  rpcCalls: [] as string[],
}));
vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_noStore: vi.fn() }));
vi.mock('../../server/jobs', () => ({
  inngest: { send: state.send, createFunction: (...args: unknown[]) => args },
}));

// The adapter substitutes transport, not domain transitions: the production
// PostgreSQL function runs unchanged against a real embedded PostgreSQL engine.
vi.mock('../../server/db', () => {
  function table(name: string) {
    const filters: Array<[string, string, unknown]> = [];
    let columns = '*';
    let sort = '';
    let count = '';
    let action = 'select';
    let inserted: Record<string, unknown>;
    const builder = {
      select(value: string) {
        columns = value;
        return builder;
      },
      insert(value: Record<string, unknown>) {
        inserted = value;
        action = 'insert';
        return builder;
      },
      delete() {
        action = 'delete';
        return builder;
      },
      eq(key: string, value: unknown) {
        filters.push([key, '=', value]);
        return builder;
      },
      lt(key: string, value: unknown) {
        filters.push([key, '<', value]);
        return builder;
      },
      gt(key: string, value: unknown) {
        filters.push([key, '>', value]);
        return builder;
      },
      order(key: string, options?: { ascending?: boolean }) {
        sort = ` order by ${key} ${options?.ascending === false ? 'desc' : 'asc'}`;
        return builder;
      },
      limit(value: number) {
        count = ` limit ${value}`;
        return builder;
      },
      async execute(single = false) {
        const values = filters.map((filter) => filter[2]);
        const where = filters.length
          ? ' where ' + filters.map(([key, op], i) => `${key} ${op} $${i + 1}`).join(' and ')
          : '';
        try {
          let rows;
          if (action === 'insert') {
            const keys = Object.keys(inserted);
            rows = (
              await state.db.query(
                `insert into ${name} (${keys.join(',')}) values (${keys.map((_, i) => '$' + (i + 1)).join(',')}) returning *`,
                Object.values(inserted),
              )
            ).rows;
          } else {
            rows = (
              await state.db.query(
                `${action === 'delete' ? 'delete' : 'select ' + columns} from ${name}${where}${sort}${count}`,
                values,
              )
            ).rows;
          }
          return { data: single ? (rows[0] ?? null) : rows, error: null };
        } catch (error) {
          return { data: null, error };
        }
      },
      maybeSingle() {
        return builder.execute(true);
      },
      then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
        return builder.execute().then(resolve, reject);
      },
    };
    return builder;
  }
  const storage = {
    async download(path: string) {
      return { data: state.files.get(path), error: !state.files.has(path) };
    },
    async upload(path: string, bytes: Uint8Array, options: { contentType: string }) {
      state.files.set(path, new Blob([new Uint8Array(bytes)], { type: options.contentType }));
      return { error: null };
    },
    async remove(paths: string[]) {
      paths.forEach((path) => state.files.delete(path));
      return { error: null };
    },
    async list(prefix: string, options: { search?: string }) {
      if (state.listErrorPrefix && prefix === state.listErrorPrefix) {
        return { error: new Error('storage list failure'), data: [] };
      }
      return {
        error: null,
        data: [...state.files.keys()]
          .filter((path) => path.startsWith(prefix + '/'))
          .map((path) => ({ name: path.slice(prefix.length + 1) }))
          .filter((file) => !options.search || file.name.includes(options.search))
          .slice(0, 100),
      };
    },
    async createSignedUploadUrl(path: string) {
      if (state.signUploadError) {
        return { error: new Error('signed upload failure'), data: null };
      }
      return { error: null, data: { signedUrl: 'https://storage.test/' + path } };
    },
    async createSignedUrl(path: string) {
      state.sign(path);
      return { error: null, data: { signedUrl: 'https://storage.test/' + path } };
    },
  };
  return {
    getCloudClient: () => ({ from: table }),
    getStorage: () => storage,
    rpc: async (operation: string, sessionId: string, input = {}) => {
      state.rpcCalls.push(operation);
      const result = await state.db.query<{ value: unknown }>(
        'select public.sanitiser_mutate($1,$2,$3::jsonb) as value',
        [operation, sessionId, JSON.stringify(input)],
      );
      return result.rows[0].value;
    },
  };
});

import {
  createSessionAction,
  deleteSessionAction,
  deleteDocumentAction,
  analyseAction,
  reviewAction,
  approvalAction,
  jobAction,
} from './actions';
import { cleanupExpiredSessions, getJob, requireSession } from './data';
import * as workflowData from './data';
import { uploadPdf, removeDocument } from './service';
import { exportPdf, previewPage } from './queries';
import { pdfJob, processPdfJob } from './jobs';
import {
  detectorsFor,
  extractDocument,
  renderSanitisedDocument,
} from '../../server/integrations/pdf-engine.mjs';
import { createSamplePdf } from '../../lib/utils';
import type { ActionResult, AnalysisResult, CreatedSession, Finding } from './types';

beforeAll(async () => {
  state.db = new PGlite();
  await state.db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  `);
  await state.db.exec(
    await readFile(new URL('../../../supabase/schema.sql', import.meta.url), 'utf8'),
  );
}, 30_000);
afterAll(async () => {
  await state.db.close();
});
beforeEach(() => {
  state.send.mockClear();
  state.sign.mockClear();
  state.signUploadError = false;
  state.listErrorPrefix = '';
  state.rpcCalls = [];
});

function data<T>(result: ActionResult): T {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.data as T;
}
function request(token: string, body?: unknown, url = 'http://localhost/') {
  return new Request(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
function context(sessionId: string) {
  return { params: Promise.resolve({ sessionId }) };
}
async function session(mode: 'anonymisation' | 'redaction' = 'anonymisation') {
  return data<CreatedSession>(await createSessionAction({ mode }));
}
async function upload(s: CreatedSession, file: File = createSamplePdf()) {
  const prepared = await uploadPdf(
    request(s.token, { phase: 'prepare', filename: file.name, size: file.size }),
    context(s.id),
  );
  expect(prepared.status).toBe(200);
  const { documentId } = await prepared.json();
  state.files.set(`${s.id}/${documentId}-source.pdf`, file);
  const completed = await uploadPdf(
    request(s.token, { phase: 'complete', documentId }),
    context(s.id),
  );
  expect(completed.status).toBe(201);
  return documentId as string;
}
async function analyse(s: CreatedSession) {
  const credentials = { sessionId: s.id, token: s.token };
  const job = data<{ jobId: string }>(await analyseAction(credentials));
  await processPdfJob(s.id, job.jobId);
  return data<AnalysisResult>(await jobAction({ ...credentials, jobId: job.jobId }));
}

it('rejects malformed input before accessing any cloud service', async () => {
  expect(await createSessionAction({ mode: 'unknown' })).toMatchObject({ ok: false, status: 400 });
  expect(await reviewAction(null)).toMatchObject({ ok: false, status: 400 });
  expect(await approvalAction({ confirmed: false })).toMatchObject({ ok: false, status: 400 });
});

it('rejects malformed sessionId and jobId route parameters before querying the database', async () => {
  const s = await session();
  const invalidSession = await requireSession(request(s.token), 'not-a-uuid');
  expect(invalidSession instanceof Response).toBe(true);
  if (invalidSession instanceof Response) {
    expect(invalidSession.status).toBe(401);
  }
  expect(
    (
      await uploadPdf(
        request(s.token, { phase: 'prepare', filename: 'sample.pdf', size: 100 }),
        context('not-a-uuid'),
      )
    ).status,
  ).toBe(401);
  expect(
    (
      await exportPdf(
        request(s.token, undefined, 'http://localhost/export?jobId=not-a-uuid'),
        context(s.id),
      )
    ).status,
  ).toBe(400);
});

it('returns the completed analysis revision when the job finishes during a poll', async () => {
  const s = await session();
  await upload(s);
  const credentials = { sessionId: s.id, token: s.token };
  const job = data<{ jobId: string }>(await analyseAction(credentials));
  const originalGetJob = workflowData.getJob;
  const poll = vi.spyOn(workflowData, 'getJob').mockImplementationOnce(async (sessionId, jobId) => {
    await processPdfJob(sessionId, jobId);
    return originalGetJob(sessionId, jobId);
  });
  try {
    const result = data<AnalysisResult>(await jobAction({ ...credentials, jobId: job.jobId }));
    expect(result.revision).toBe(1);
    expect(
      await reviewAction({ ...credentials, revision: result.revision, findings: result.findings }),
    ).toMatchObject({ ok: true });
  } finally {
    poll.mockRestore();
  }
});

describe.each(['anonymisation', 'redaction'] as const)('%s workflow', (mode) => {
  it('preserves private ownership, review revisions, approval idempotency, PDF processing and deletion', async () => {
    const s = await session(mode);
    const other = await session(mode);
    const credentials = { sessionId: s.id, token: s.token };
    expect(await deleteSessionAction({ ...credentials, token: other.token })).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(await analyseAction(credentials)).toMatchObject({ ok: false, status: 409 });
    await upload(s);
    const result = await analyse(s);
    expect(result.findings.map((finding) => finding.value)).toEqual([
      'Amelia Bennett',
      'amelia.bennett@example.com',
      '+44 7700 900 123',
      '24 Willow Lane, London',
      'NB-2048-731',
      '14 March 1990',
    ]);
    expect(result.pageCount).toBe(1);
    const email = result.findings.find((finding) =>
      finding.value.includes('amelia.bennett@example.com'),
    );
    expect(email).toBeDefined();
    if (!email) throw new Error('Expected email finding to be detected.');
    expect(email.rect.y).toBeLessThan(336);
    expect(email.rect.y + email.rect.height).toBeGreaterThan(336);
    const firstRevision = result.revision;
    await processPdfJob(s.id, result.jobId); // A delivered job retry is a no-op.
    const retry = data<AnalysisResult>(await jobAction({ ...credentials, jobId: result.jobId }));
    expect(retry.revision).toBe(firstRevision);
    expect(
      await reviewAction({ ...credentials, revision: firstRevision, findings: [email, email] }),
    ).toMatchObject({ ok: false });
    const findings: Finding[] = result.findings.map((f) => ({
      ...f,
      status: f.id === email.id ? 'selected' : 'excluded',
    }));
    const saved = data<{ revision: number }>(
      await reviewAction({ ...credentials, revision: firstRevision, findings }),
    );
    expect(
      await approvalAction({ ...credentials, revision: firstRevision, confirmed: true }),
    ).toMatchObject({ ok: false, status: 409 });
    const exported = data<{ jobId: string }>(
      await approvalAction({ ...credentials, revision: saved.revision, confirmed: true }),
    );
    expect(
      data<{ jobId: string }>(
        await approvalAction({ ...credentials, revision: saved.revision, confirmed: true }),
      ).jobId,
    ).toBe(exported.jobId);
    expect(
      await reviewAction({ ...credentials, revision: saved.revision, findings }),
    ).toMatchObject({ ok: false, status: 409 });
    await processPdfJob(s.id, exported.jobId);
    const row = await getJob(s.id, exported.jobId);
    expect(row?.result_json).toBeTruthy();
    if (!row?.result_json) throw new Error('Expected completed export job result.');
    const outputPath = JSON.parse(row.result_json).outputPath;
    const outputBlob = state.files.get(outputPath);
    expect(outputBlob).toBeDefined();
    if (!outputBlob) throw new Error('Expected exported PDF blob in storage.');
    const pdf = await PDFDocument.load(await outputBlob.arrayBuffer());
    expect(pdf.getPageCount()).toBe(1);
    const downloadUrl = `http://localhost/export?jobId=${exported.jobId}`;
    expect(
      (await exportPdf(request(other.token, undefined, downloadUrl), context(s.id))).status,
    ).toBe(401);
    expect((await exportPdf(request(s.token, undefined, downloadUrl), context(s.id))).status).toBe(
      200,
    );
    expect(state.sign).toHaveBeenCalledWith(outputPath);
    const rescanned = await analyse(s);
    expect(rescanned.findings.find((f) => f.id === email.id)?.status).toBe('selected');
    expect(await jobAction({ ...credentials, jobId: exported.jobId })).toMatchObject({
      ok: false,
      status: 409,
    });
    expect((await exportPdf(request(s.token, undefined, downloadUrl), context(s.id))).status).toBe(
      409,
    );
    expect(await deleteSessionAction(credentials)).toMatchObject({ ok: true });
    expect([...state.files.keys()].some((path) => path.startsWith(s.id + '/'))).toBe(false);
    expect(await deleteSessionAction(credentials)).toMatchObject({ ok: false, status: 401 });
  }, 30_000);
});

it('does not queue missing uploads or allow a different document to be finalized', async () => {
  const s = await session();
  const prepared = await uploadPdf(
    request(s.token, { phase: 'prepare', filename: 'sample.pdf', size: 100 }),
    context(s.id),
  );
  expect(prepared.status).toBe(200);
  expect(await analyseAction({ sessionId: s.id, token: s.token })).toMatchObject({
    ok: false,
    status: 409,
  });
  expect(state.send).not.toHaveBeenCalled();
  expect(
    (
      await uploadPdf(
        request(s.token, { phase: 'complete', documentId: randomUUID() }),
        context(s.id),
      )
    ).status,
  ).toBe(409);
  expect(
    (
      await uploadPdf(
        request(s.token, { phase: 'prepare', filename: 'sample.pdf', size: 21 * 1024 * 1024 }),
        context(s.id),
      )
    ).status,
  ).toBe(413);
});

it('re-sends a queued job after event delivery fails without creating another job', async () => {
  const s = await session();
  await upload(s);
  state.send.mockRejectedValueOnce(new Error('network'));
  const credentials = { sessionId: s.id, token: s.token };
  expect(await analyseAction(credentials)).toMatchObject({ ok: false, status: 503 });
  const retried = data<{ jobId: string }>(await analyseAction(credentials));
  const rows = await state.db.query<{ id: string }>(
    'select id from sanitiser_jobs where session_id=$1',
    [s.id],
  );
  expect(rows.rows.map((row) => row.id)).toEqual([retried.jobId]);
  expect(state.send).toHaveBeenCalledTimes(2);
  expect(await deleteDocumentAction(credentials)).toMatchObject({ ok: false, status: 409 });
  await processPdfJob(s.id, retried.jobId);
});

it('rejects expired tokens and clears late uploads while retaining cleanup tombstones', async () => {
  const s = await session();
  const path = `${s.id}/abandoned-source.pdf`;
  await state.db.query('update sanitiser_sessions set expires_at=$1 where id=$2', [
    Date.now() - 1000,
    s.id,
  ]);
  expect((await requireSession(request(s.token), s.id)) instanceof Response).toBe(true);
  state.files.set(path, new Blob(['private']));
  await cleanupExpiredSessions();
  expect(state.files.has(path)).toBe(false);
  state.files.set(path, new Blob(['late upload']));
  await cleanupExpiredSessions();
  expect(state.files.has(path)).toBe(false);
  await state.db.query('update sanitiser_sessions set expires_at=$1 where id=$2', [
    Date.now() - 4 * 60 * 60 * 1000,
    s.id,
  ]);
  await cleanupExpiredSessions();
  expect(
    (await state.db.query('select id from sanitiser_sessions where id=$1', [s.id])).rows,
  ).toHaveLength(0);
});

it('denies database access to anonymous and authenticated roles', async () => {
  for (const role of ['anon', 'authenticated']) {
    await state.db.exec(`set role ${role}`);
    try {
      await expect(state.db.query('select * from public.sanitiser_sessions')).rejects.toThrow();
      await expect(
        state.db.query("select public.sanitiser_mutate('touch',$1,'{}')", [randomUUID()]),
      ).rejects.toThrow();
    } finally {
      await state.db.exec('reset role');
    }
  }
});

it('does not sign nonexistent or out-of-range page previews', async () => {
  const s = await session();
  await upload(s);
  const params = { params: Promise.resolve({ sessionId: s.id, pageNumber: '1' }) };
  expect((await previewPage(request(s.token), params)).status).toBe(404);
  expect(state.sign).not.toHaveBeenCalled();
});

it('revokes queued work and removes private metadata when a session is cleared', async () => {
  const s = await session();
  await upload(s);
  const credentials = { sessionId: s.id, token: s.token };
  const job = data<{ jobId: string }>(await analyseAction(credentials));
  expect(await deleteSessionAction(credentials)).toMatchObject({ ok: true });
  await expect(processPdfJob(s.id, job.jobId)).rejects.toThrow();
  expect(await getJob(s.id, job.jobId)).toBeNull();
  const tombstone = await state.db.query<{
    token_hash: string;
    review_json: string;
    document_id: string | null;
  }>('select token_hash, review_json, document_id from sanitiser_sessions where id=$1', [s.id]);
  expect(tombstone.rows[0]).toEqual({ token_hash: '', review_json: '{}', document_id: null });
  expect([...state.files.keys()].some((path) => path.startsWith(s.id + '/'))).toBe(false);
});

it('cleans every page of expired sessions without skipping rows deleted in earlier pages', async () => {
  await state.db.query(`insert into sanitiser_sessions(id,token_hash,mode,created_at,expires_at)
    select md5(n::text)::uuid,'','redaction',0,1 from generate_series(1,105) n`);
  await cleanupExpiredSessions();
  expect(
    (await state.db.query('select id from sanitiser_sessions where expires_at=1')).rows,
  ).toHaveLength(0);
});

it('rejects an uploaded object whose actual bytes disagree with the reserved PDF', async () => {
  const s = await session();
  const prepared = await uploadPdf(
    request(s.token, { phase: 'prepare', filename: 'invalid.pdf', size: 10 }),
    context(s.id),
  );
  const { documentId } = await prepared.json();
  state.files.set(`${s.id}/${documentId}-source.pdf`, new Blob(['not a pdf!']));
  expect(
    (await uploadPdf(request(s.token, { phase: 'complete', documentId }), context(s.id))).status,
  ).toBe(415);
  expect(await analyseAction({ sessionId: s.id, token: s.token })).toMatchObject({
    ok: false,
    status: 415,
  });
  expect(state.send).not.toHaveBeenCalled();
});

it('detects parentheses phones, ISO/month-first dates, and rejects lowercase names', () => {
  const text = [
    'Full name: not provided here',
    'Client name: Maria Santos',
    'Phone: (02) 8123 4567 and +1 (555) 123-4567',
    'Date of birth: 1990-03-14',
    'DOB: March 14, 1990',
    'Client reference: none',
    'Client reference: AC-9012-44',
  ].join('\n');
  const values = detectorsFor(text).map((match: { value: string }) => match.value);
  expect(values).toEqual([
    'Maria Santos',
    '(02) 8123 4567',
    '+1 (555) 123-4567',
    '1990-03-14',
    'March 14, 1990',
    'AC-9012-44',
  ]);
});

it('joins adjacent split-run email items without inserting spaces and enforces page/pixel/text limits', async () => {
  const splitPdf = await PDFDocument.create();
  const font = await splitPdf.embedFont(StandardFonts.Helvetica);
  const page = splitPdf.addPage([400, 200]);
  const prefix = 'amelia.';
  page.drawText(prefix, { x: 40, y: 100, size: 12, font });
  page.drawText('bennett@example.com', {
    x: 40 + font.widthOfTextAtSize(prefix, 12),
    y: 100,
    size: 12,
    font,
  });
  const splitResult = await extractDocument(await splitPdf.save(), 'redaction', {}, async () => {});
  expect(splitResult.findings.map((finding: { value: string }) => finding.value)).toEqual([
    'amelia.bennett@example.com',
  ]);

  const overPageLimit = await PDFDocument.create();
  for (let i = 0; i < 41; i += 1) overPageLimit.addPage([200, 200]);
  await expect(
    extractDocument(await overPageLimit.save(), 'redaction', {}, async () => {}),
  ).rejects.toThrow(/limit is 40/i);

  const overPixelLimit = await PDFDocument.create();
  overPixelLimit.addPage([4500, 4000]);
  await expect(
    extractDocument(await overPixelLimit.save(), 'redaction', {}, async () => {}),
  ).rejects.toThrow(/too many large pages/i);

  const blankPdf = await PDFDocument.create();
  blankPdf.addPage([200, 200]);
  await expect(
    extractDocument(await blankPdf.save(), 'redaction', {}, async () => {}),
  ).rejects.toThrow(/no selectable text/i);

  const mixedPdf = await PDFDocument.create();
  const mixedFont = await mixedPdf.embedFont(StandardFonts.Helvetica);
  mixedPdf.addPage([200, 200]);
  mixedPdf
    .addPage([300, 200])
    .drawText('Email: ok@example.com', { x: 20, y: 100, size: 12, font: mixedFont });
  const mixedResult = await extractDocument(await mixedPdf.save(), 'redaction', {}, async () => {});
  expect(mixedResult.warnings).toHaveLength(1);
  expect(mixedResult.findings).toHaveLength(1);

  // 4 pages x (3500x3500 = 12.25M) = 49M base pixels (<80M at 1x, >80M at 1.5x); export scales down safely.
  const largePdf = await PDFDocument.create();
  const largeFont = await largePdf.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 4; i += 1) {
    largePdf
      .addPage([3500, 3500])
      .drawText('Email: big@example.com', { x: 40, y: 3400, size: 16, font: largeFont });
  }
  const largeBytes = await largePdf.save();
  const largeAnalysis = await extractDocument(largeBytes, 'redaction', {}, async () => {});
  const largeExport = await renderSanitisedDocument(
    largeBytes,
    'redaction',
    largeAnalysis.findings,
  );
  const loadedLarge = await PDFDocument.load(largeExport);
  expect(loadedLarge.getPageCount()).toBe(4);
}, 30_000);

it('rejects null review status/replacement in SQL, rolls back failed upload prep, and tolerates storage errors on removeDocument', async () => {
  const s = await session();
  expect(
    (
      await uploadPdf(
        request(s.token, { phase: 'prepare', filename: 'tiny.pdf', size: 4 }),
        context(s.id),
      )
    ).status,
  ).toBe(415);

  state.signUploadError = true;
  expect(
    (
      await uploadPdf(
        request(s.token, { phase: 'prepare', filename: 'ok.pdf', size: 100 }),
        context(s.id),
      )
    ).status,
  ).toBe(503);
  state.signUploadError = false;

  await upload(s);
  const analysis = await analyse(s);
  const nullStatusRes = await state.db.query<{ value: { status: number } }>(
    'select public.sanitiser_mutate($1,$2,$3::jsonb) as value',
    [
      'save_review',
      s.id,
      JSON.stringify({
        revision: analysis.revision,
        findings: analysis.findings.map((f, index) => ({
          id: f.id,
          replacement: index === 0 ? null : f.replacement,
          status: index === 0 ? null : f.status,
        })),
      }),
    ],
  );
  expect(nullStatusRes.rows[0].value.status).toBe(400);

  state.listErrorPrefix = s.id;
  const removed = await removeDocument(request(s.token, {}), context(s.id));
  expect(removed.status).toBe(200);
});

it('skips purge_expired RPC on tombstones, isolates cleanup errors, and marks failed jobs via pdfJob onFailure', async () => {
  const broken = await session();
  const healthy = await session();
  await state.db.query('update sanitiser_sessions set expires_at=$1 where id in ($2,$3)', [
    Date.now() - 1000,
    broken.id,
    healthy.id,
  ]);

  await cleanupExpiredSessions();
  state.rpcCalls = [];
  state.files.set(`${healthy.id}/late.pdf`, new Blob(['late']));
  state.listErrorPrefix = broken.id;
  await expect(cleanupExpiredSessions()).rejects.toThrow();
  expect(state.files.has(`${healthy.id}/late.pdf`)).toBe(false);
  expect(state.rpcCalls).not.toContain('purge_expired');

  state.listErrorPrefix = '';
  const s = await session();
  await upload(s);
  const job = data<{ jobId: string }>(await analyseAction({ sessionId: s.id, token: s.token }));
  const [config] = pdfJob as unknown as [
    { onFailure: (ctx: { event: { data: { event: { data: unknown } } } }) => Promise<void> },
  ];
  await config.onFailure({
    event: { data: { event: { data: { sessionId: s.id, jobId: job.jobId } } } },
  });
  const failed = await getJob(s.id, job.jobId);
  expect(failed?.status).toBe('failed');
});
