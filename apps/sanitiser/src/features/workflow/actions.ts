'use server';

import { z } from 'zod';
import { modeSchema, sessionSchema, reviewSchema, approvalSchema, jobSchema } from './schemas';
import {
  createWorkflowSession,
  deleteWorkflowSession,
  removeDocument,
  analyseDocument,
  updateReview,
  approveReview,
} from './service';
import { queryJob } from './queries';
import type { ActionResult, CreatedSession, JobStatus, JobResult } from './types';

// Sessions are anonymous capabilities: creation is public; every subsequent
// operation reauthorizes the in-memory bearer token in the feature service.
async function execute<T>(
  schema: z.ZodType,
  input: unknown,
  operation: (
    request: Request,
    context: { params: Promise<{ sessionId: string; jobId: string }> },
  ) => Promise<Response>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: 'The request is invalid. Check your review and try again.',
      status: 400,
    };
  const value = parsed.data as Record<string, unknown>;
  const { sessionId, token, jobId, ...body } = value;
  // Adapt to the same authorization and validation used by the binary HTTP
  // adapters. This Request stays in-process; no internal HTTP call is made.
  const request = new Request('http://sanitiser.internal/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(typeof token === 'string' ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  try {
    const response = await operation(request, {
      params: Promise.resolve({ sessionId: String(sessionId ?? ''), jobId: String(jobId ?? '') }),
    });
    const data = await response.json();
    return response.ok
      ? { ok: true, data }
      : { ok: false, error: data.error, status: response.status };
  } catch {
    return { ok: false, error: 'The request failed. Please try again.', status: 503 };
  }
}

export async function createSessionAction(input: unknown) {
  return execute<CreatedSession>(modeSchema, input, createWorkflowSession);
}
export async function deleteSessionAction(input: unknown) {
  return execute<{ deleted: boolean }>(sessionSchema, input, deleteWorkflowSession);
}
export async function deleteDocumentAction(input: unknown) {
  return execute<{ deleted: boolean }>(sessionSchema, input, removeDocument);
}
export async function analyseAction(input: unknown) {
  return execute<{ jobId: string; status: JobStatus }>(sessionSchema, input, analyseDocument);
}
export async function reviewAction(input: unknown) {
  return execute<{ revision: number }>(reviewSchema, input, updateReview);
}
export async function approvalAction(input: unknown) {
  return execute<{ jobId: string; status: JobStatus }>(approvalSchema, input, approveReview);
}
export async function jobAction(input: unknown) {
  return execute<JobResult>(jobSchema, input, queryJob);
}
