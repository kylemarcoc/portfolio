'use client';

import type { SanitisationMode, JobStatus, JobResult, CreatedSession, Finding } from './types';
import { modeSchema, reviewSchema } from './schemas';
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

export class SanitiserApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'SanitiserApiError';
  }
}

async function request<T>(path: string, token?: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  headers.set('Cache-Control', 'no-store');
  const response = await fetch(`${apiRoot}${path}`, { ...init, headers, cache: 'no-store' });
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
  return response.json() as Promise<T>;
}

export function createServerSession(mode: SanitisationMode) {
  return unwrapAction<CreatedSession>(createSessionAction(modeSchema.parse({ mode })));
}

export async function uploadDocument(sessionId: string, token: string, file: File) {
  const path = `/sessions/${encodeURIComponent(sessionId)}/documents`;
  const prepared = await request<{ documentId: string; uploadUrl: string }>(path, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phase: 'prepare', filename: file.name, size: file.size }),
  });
  // The session bearer and service-role key are never sent to Storage.
  const uploaded = await fetch(prepared.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
  });
  if (!uploaded.ok)
    throw new SanitiserApiError('The PDF could not be uploaded. Please retry.', uploaded.status);
  return request<{ documentId: string; filename: string; size: number }>(path, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phase: 'complete', documentId: prepared.documentId }),
  });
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

async function fetchPrivateFile(path: string, token: string, signal?: AbortSignal) {
  const signed = await fetch(path, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  if (!signed.ok)
    throw new SanitiserApiError('This file is unavailable. Please retry.', signed.status);
  const { url } = (await signed.json()) as { url: string };
  const response = await fetch(url, {
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    ...(signal ? { signal } : {}),
  });
  if (!response.ok)
    throw new SanitiserApiError(
      'This file could not be downloaded. Please retry.',
      response.status,
    );
  return response.blob();
}

export function fetchPagePreview(
  sessionId: string,
  token: string,
  page: number,
  signal?: AbortSignal,
) {
  return fetchPrivateFile(
    `${apiRoot}/sessions/${encodeURIComponent(sessionId)}/pages/${page}`,
    token,
    signal,
  );
}

export function startApproval(sessionId: string, token: string, revision: number) {
  return unwrapAction<{ jobId: string; status: JobStatus }>(
    approvalAction({ sessionId, token, revision, confirmed: true }),
  );
}

export async function downloadExport(sessionId: string, token: string, jobId: string) {
  const result = await unwrapAction<JobResult>(jobAction({ sessionId, token, jobId }));
  if (!result.downloadUrl)
    throw new SanitiserApiError('The sanitised PDF is not ready to download.', 409);
  return fetchPrivateFile(result.downloadUrl, token);
}

export async function deleteServerSession(sessionId: string, token: string) {
  await unwrapAction(deleteSessionAction({ sessionId, token }));
}

async function unwrapAction<T>(pending: Promise<import('./types').ActionResult<T>>) {
  const result = await pending;
  if (!result.ok) throw new SanitiserApiError(result.error, result.status);
  return result.data;
}
