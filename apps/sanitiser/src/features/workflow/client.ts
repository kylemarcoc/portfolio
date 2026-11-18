'use client';

import { z } from 'zod';
import type {
  ActionResult,
  CreatedSession,
  Finding,
  JobResult,
  JobStatus,
  SanitisationMode,
} from './types';
import { jobSchema, modeSchema, reviewSchema, sessionSchema } from './schemas';
import {
  createSessionAction,
  deleteSessionAction,
  deleteDocumentAction,
  analyseAction,
  reviewAction,
  approvalAction,
  jobAction,
} from './actions';

const apiRoot = '/portfolio/sanitiser/api/v1';
const preparedUploadSchema = z.object({ documentId: z.uuid(), uploadUrl: z.string() });
const completedUploadSchema = z.object({
  documentId: z.uuid(),
  filename: z.string().min(1),
  size: z.number().int().positive(),
});
const signedDownloadSchema = z.object({ url: z.string() });
const exportJobSchema = z.object({
  jobId: jobSchema.shape.jobId,
  status: z.enum(['queued', 'processing', 'completed', 'failed']),
  downloadUrl: z.string().min(1).optional(),
});

export class SanitiserApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'SanitiserApiError';
  }
}

function invalidResponse() {
  return new SanitiserApiError('The file response was invalid. Please retry.', 502);
}

function validateFileResponse<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw invalidResponse();
  return parsed.data;
}

async function readFileResponse<T>(response: Response, schema: z.ZodType<T>) {
  const data: unknown = await response.json().catch((error: unknown) => {
    if (error instanceof Error && error.name === 'AbortError') throw createAbortError();
    throw invalidResponse();
  });
  return validateFileResponse(schema, data);
}

function requireFileIdentifier(schema: z.ZodType<string>, value: string) {
  if (!schema.safeParse(value).success)
    throw new SanitiserApiError('The file request was invalid.', 400);
  return value;
}

async function request(path: string, token: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Cache-Control', 'no-store');
  try {
    return await fetch(`${apiRoot}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
      mode: 'same-origin',
      credentials: 'same-origin',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });
  } catch {
    if (init.signal?.aborted) throw createAbortError();
    throw new SanitiserApiError('The file request failed. Please retry.', 503);
  }
}

async function requestUpload<T>(path: string, token: string, body: object, schema: z.ZodType<T>) {
  const response = await request(path, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    let message = 'The request failed. Your review is still available; please try again.';
    try {
      const error = (await response.json()) as { error?: unknown };
      if (typeof error.error === 'string') message = error.error;
    } catch {
      // Keep the readable fallback when a server or proxy returns a non-JSON error.
    }
    throw new SanitiserApiError(message, response.status);
  }
  return readFileResponse(response, schema);
}

function requireStorageBaseUrl(value: string | null) {
  if (!value) throw new SanitiserApiError('Private file storage is unavailable.', 503);
  return new URL(value);
}

function validateStorageUrl(
  value: string,
  base: URL,
  sessionId: string,
  uploadDocumentId?: string,
) {
  if (!/^https:\/\//i.test(value) || /[\s\\#]/u.test(value)) throw invalidResponse();
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw invalidResponse();
  }

  const route = uploadDocumentId ? 'object/upload/sign' : 'object/sign';
  const prefix = `${base.pathname}${route}/sanitiser-private/${sessionId}/`;
  const isExpectedPath = uploadDocumentId
    ? url.pathname === `${prefix}${uploadDocumentId}-source.pdf`
    : url.pathname.startsWith(prefix) && /^[\w.-]+$/.test(url.pathname.slice(prefix.length));
  const tokens = url.searchParams.getAll('token');
  if (
    url.protocol !== 'https:' ||
    url.origin !== base.origin ||
    url.username ||
    url.password ||
    !isExpectedPath ||
    tokens.length !== 1 ||
    !tokens[0]
  ) {
    throw invalidResponse();
  }

  // Preserve the provider's signed query and optional download parameters as issued.
  return value;
}

async function fetchStorage(
  url: string,
  { file, signal }: { file?: File; signal?: AbortSignal },
  failureMessage: string,
) {
  let response: Response;
  try {
    response = await fetch(url, {
      ...(file
        ? { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: file }
        : {}),
      ...(signal ? { signal } : {}),
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });
  } catch {
    if (signal?.aborted) throw createAbortError();
    throw new SanitiserApiError(failureMessage, 503);
  }
  if (!response.ok) throw new SanitiserApiError(failureMessage, response.status);
  return response;
}

export function createServerSession(mode: SanitisationMode) {
  return unwrapAction<CreatedSession>(createSessionAction(modeSchema.parse({ mode })));
}

export async function uploadDocument(
  sessionId: string,
  token: string,
  file: File,
  storageBaseUrl: string | null,
) {
  const id = requireFileIdentifier(sessionSchema.shape.sessionId, sessionId);
  const base = requireStorageBaseUrl(storageBaseUrl);
  const path = `/sessions/${id}/documents/`;
  const prepared = await requestUpload(
    path,
    token,
    { phase: 'prepare', filename: file.name, size: file.size },
    preparedUploadSchema,
  );
  const uploadUrl = validateStorageUrl(prepared.uploadUrl, base, id, prepared.documentId);
  await fetchStorage(uploadUrl, { file }, 'The PDF could not be uploaded. Please retry.');
  const completed = await requestUpload(
    path,
    token,
    { phase: 'complete', documentId: prepared.documentId },
    completedUploadSchema,
  );
  if (completed.documentId !== prepared.documentId || completed.size !== file.size)
    throw invalidResponse();
  return completed;
}

export async function deleteServerDocument(sessionId: string, token: string) {
  await unwrapAction(deleteDocumentAction({ sessionId, token }));
}

export function startAnalysis(sessionId: string, token: string) {
  return unwrapAction<{ jobId: string; status: JobStatus }>(analyseAction({ sessionId, token }));
}

function createAbortError() {
  const error = new Error('The request was aborted.');
  error.name = 'AbortError';
  return error;
}

export async function waitForJob<T extends JobResult>(
  sessionId: string,
  token: string,
  jobId: string,
  onStatus?: (status: JobStatus) => void,
  signal?: AbortSignal,
): Promise<T> {
  const deadline = Date.now() + 600_000;
  while (Date.now() < deadline) {
    if (signal?.aborted) throw createAbortError();
    const result = await unwrapAction<JobResult>(jobAction({ sessionId, token, jobId }));
    if (signal?.aborted) throw createAbortError();
    onStatus?.(result.status);
    if (result.status === 'failed') {
      throw new SanitiserApiError(result.error || 'PDF processing failed. Please try again.', 422);
    }
    if (result.status === 'completed') return result as T;
    await new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(createAbortError());
        return;
      }
      const onAbort = () => {
        globalThis.clearTimeout(timer);
        reject(createAbortError());
      };
      const timer = globalThis.setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, 1500);
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }
  throw new SanitiserApiError(
    'PDF processing is taking longer than expected. Try again in a moment.',
    408,
  );
}

export function saveReview(
  sessionId: string,
  token: string,
  revision: number,
  findings: Finding[],
) {
  return unwrapAction<{ revision: number }>(
    reviewAction(
      reviewSchema.parse({
        sessionId,
        token,
        revision,
        findings: findings.map(({ id, replacement, status }) => ({ id, replacement, status })),
      }),
    ),
  );
}

async function fetchPrivateFile(
  path: string,
  sessionId: string,
  token: string,
  storageBaseUrl: string | null,
  signal?: AbortSignal,
) {
  const base = requireStorageBaseUrl(storageBaseUrl);
  const init = signal ? { signal } : {};
  const signed = await request(path, token, init);
  if (!signed.ok)
    throw new SanitiserApiError('This file is unavailable. Please retry.', signed.status);
  const { url } = await readFileResponse(signed, signedDownloadSchema);
  const response = await fetchStorage(
    validateStorageUrl(url, base, sessionId),
    init,
    'This file could not be downloaded. Please retry.',
  );
  return response.blob();
}

export async function fetchPagePreview(
  sessionId: string,
  token: string,
  page: number,
  storageBaseUrl: string | null,
  signal?: AbortSignal,
) {
  const id = requireFileIdentifier(sessionSchema.shape.sessionId, sessionId);
  if (!Number.isSafeInteger(page) || page < 1)
    throw new SanitiserApiError('The file request was invalid.', 400);
  return fetchPrivateFile(`/sessions/${id}/pages/${page}/`, id, token, storageBaseUrl, signal);
}

export function startApproval(sessionId: string, token: string, revision: number) {
  return unwrapAction<{ jobId: string; status: JobStatus }>(
    approvalAction({ sessionId, token, revision, confirmed: true }),
  );
}

export async function downloadExport(
  sessionId: string,
  token: string,
  jobId: string,
  storageBaseUrl: string | null,
) {
  const id = requireFileIdentifier(sessionSchema.shape.sessionId, sessionId);
  const exportId = requireFileIdentifier(jobSchema.shape.jobId, jobId);
  const result = validateFileResponse(
    exportJobSchema,
    await unwrapAction(jobAction({ sessionId: id, token, jobId: exportId })),
  );
  if (result.jobId !== exportId) throw invalidResponse();
  if (result.status !== 'completed' || !result.downloadUrl)
    throw new SanitiserApiError('The sanitised PDF is not ready to download.', 409);

  const path = `/sessions/${id}/export`;
  const query = new URLSearchParams({ jobId: exportId });
  // The job contract uses the slashless path. Fetch the canonical Next.js route directly.
  if (result.downloadUrl !== `${apiRoot}${path}?${query}`) throw invalidResponse();
  return fetchPrivateFile(`${path}/?${query}`, id, token, storageBaseUrl);
}

export async function deleteServerSession(sessionId: string, token: string) {
  await unwrapAction(deleteSessionAction({ sessionId, token }));
}

async function unwrapAction<T>(pending: Promise<ActionResult<T>>) {
  const result = await pending;
  if (!result.ok) throw new SanitiserApiError(result.error, result.status);
  return result.data;
}
