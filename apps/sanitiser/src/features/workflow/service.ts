import 'server-only';
import { randomUUID } from 'node:crypto';
import {
  createSession,
  getSessionDocument,
  MAX_PDF_BYTES,
  purgeSessionFiles,
  requireSession,
  safeFilename,
} from './data';
import { getStorage, rpc } from '../../server/db';
import { inngest } from '../../server/jobs';
import { jsonError, jsonSuccess, isResponse } from '../../lib/http-responses';
import type { DocumentRow } from './types';

type Context = { params: Promise<{ sessionId: string }> };
type MutationResult = {
  error?: string;
  status?: number | string;
  jobId?: string;
  [key: string]: unknown;
};

function mutationResponse(result: MutationResult, status = 200) {
  return result.error
    ? jsonError(result.error, typeof result.status === 'number' ? result.status : 409)
    : jsonSuccess(result, status);
}

export async function createWorkflowSession(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !['anonymisation', 'redaction'].includes(body.mode))
    return jsonError('Choose an anonymisation or redaction mode.', 400);
  try {
    return jsonSuccess(await createSession(body.mode), 201);
  } catch {
    return jsonError('A session could not be created. Please try again.', 503);
  }
}

export async function deleteWorkflowSession(request: Request, { params }: Context) {
  try {
    const { sessionId } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const result = await rpc<MutationResult>('delete_session', session.id);
    if (result.error) return mutationResponse(result);
    // Revoke access before deleting objects. Scheduled cleanup retries failures.
    await purgeSessionFiles(session.id).catch(() => undefined);
    return mutationResponse(result);
  } catch {
    return jsonError('The session could not be deleted. Please try again.', 503);
  }
}

async function verifyStoredPdf(
  document: DocumentRow,
  messages: { missing: string; sizeMismatchStatus: 409 | 415; invalid: string },
): Promise<number | Response> {
  const { data, error } = await getStorage().download(document.source_path);
  if (error || !data) return jsonError(messages.missing, 409);
  if (data.size !== document.size || data.size > MAX_PDF_BYTES) {
    return jsonError(
      messages.sizeMismatchStatus === 409 ? messages.missing : messages.invalid,
      messages.sizeMismatchStatus,
    );
  }
  const header = new TextDecoder().decode(await data.slice(0, 5).arrayBuffer());
  if (header !== '%PDF-') return jsonError(messages.invalid, 415);
  return data.size;
}

async function startJob(request: Request, { params }: Context, kind: 'analysis' | 'export') {
  try {
    const { sessionId } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const document = await getSessionDocument(session);
    if (isResponse(document)) return document;
    // A reserved upload is not usable until Storage actually contains a valid PDF.
    const verifiedSize = await verifyStoredPdf(document, {
      missing: 'Upload the PDF completely before continuing.',
      sizeMismatchStatus: 409,
      invalid: 'Please choose a valid PDF document.',
    });
    if (isResponse(verifiedSize)) return verifiedSize;
    const input = kind === 'export' ? await request.json().catch(() => null) : {};
    if (!input) return jsonError('Confirm the review before continuing.', 400);
    const result = await rpc<MutationResult>(
      kind === 'analysis' ? 'start_analysis' : 'start_export',
      session.id,
      { ...input, jobId: randomUUID() },
    );
    if (result.error || !result.jobId) return mutationResponse(result);
    if (result.status === 'completed') return mutationResponse(result, 202);
    // Re-sending a pending job is safe, including after an uncertain send failure.
    await inngest.send({
      id: result.jobId,
      name: 'sanitiser/pdf.requested',
      data: { sessionId: session.id, jobId: result.jobId },
    });
    return mutationResponse(result, 202);
  } catch {
    return jsonError('PDF processing could not be scheduled. Please retry.', 503);
  }
}

export function analyseDocument(request: Request, context: Context) {
  return startJob(request, context, 'analysis');
}
export function approveReview(request: Request, context: Context) {
  return startJob(request, context, 'export');
}

export async function updateReview(request: Request, { params }: Context) {
  try {
    const { sessionId } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const input = await request.json().catch(() => null);
    if (!input) return jsonError('Review changes could not be read.', 400);
    return mutationResponse(await rpc<MutationResult>('save_review', session.id, input));
  } catch {
    return jsonError('The review could not be saved. Please try again.', 503);
  }
}

// Only small metadata reaches Vercel. The browser PUTs bytes to the signed,
// insert-only Storage URL, then finalizes with the same private session token.
export async function uploadPdf(request: Request, { params }: Context) {
  try {
    const { sessionId } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const input = await request.json().catch(() => null);
    if (!input) return jsonError('The upload metadata is invalid.', 400);
    if (input.phase === 'complete') {
      const document = await getSessionDocument(session);
      if (isResponse(document)) return document;
      if (input.documentId !== document.id)
        return jsonError('The upload changed. Please retry.', 409);
      const verifiedSize = await verifyStoredPdf(document, {
        missing: 'The PDF has not finished uploading. Please retry.',
        sizeMismatchStatus: 415,
        invalid: 'This file does not appear to be a valid PDF of the expected size.',
      });
      if (isResponse(verifiedSize)) return verifiedSize;
      return jsonSuccess(
        { documentId: document.id, filename: document.filename, size: verifiedSize },
        201,
      );
    }
    if (
      input.phase !== 'prepare' ||
      typeof input.filename !== 'string' ||
      !/\.pdf$/i.test(input.filename)
    )
      return jsonError('Please choose a PDF document (.pdf).', 415);
    if (!Number.isInteger(input.size) || input.size < 8)
      return jsonError('Please choose a valid PDF document.', 415);
    if (input.size > MAX_PDF_BYTES)
      return jsonError('Choose a PDF document no larger than 20 MB.', 413);
    const documentId = randomUUID();
    const path = `${session.id}/${documentId}-source.pdf`;
    const reserved = await rpc<MutationResult>('reserve_upload', session.id, {
      id: documentId,
      filename: safeFilename(input.filename),
      size: input.size,
      path,
    });
    if (reserved.error) return mutationResponse(reserved);
    const signed = await getStorage().createSignedUploadUrl(path, { upsert: false });
    if (signed.error) {
      await rpc('remove_document', session.id).catch(() => undefined);
      return jsonError('The PDF upload could not be prepared. Please retry.', 503);
    }
    return jsonSuccess({ documentId, uploadUrl: signed.data.signedUrl });
  } catch {
    return jsonError('The PDF upload request failed. Please retry.', 503);
  }
}

export async function removeDocument(request: Request, { params }: Context) {
  try {
    const { sessionId } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const documentId = session.document_id;
    const result = await rpc<MutationResult>('remove_document', session.id);
    if (result.error) return mutationResponse(result);
    if (documentId) {
      try {
        const storage = getStorage();
        while (true) {
          const listed = await storage.list(session.id, { limit: 100, search: `${documentId}-` });
          if (listed.error) break;
          const paths = listed.data
            .filter((file) => file.name.startsWith(`${documentId}-`))
            .map((file) => `${session.id}/${file.name}`);
          if (!paths.length) break;
          const removed = await storage.remove(paths);
          if (removed.error) break;
        }
      } catch {
        // DB reference is already removed; session expiry cleanup deletes leftover files.
      }
    }
    return mutationResponse(result);
  } catch {
    return jsonError('The document could not be removed. Please try again.', 503);
  }
}
