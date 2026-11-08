import 'server-only';
import { unstable_noStore as noStore } from 'next/cache';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { getDatabase, getSessionDocument } from './data';
import type { Finding, JobRow } from './types';
import { requireSession } from './data';
import { jsonError, jsonSuccess, isResponse } from '../../lib/utils';

export async function exportPdf(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  noStore();
  const { sessionId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;
  const jobId = new URL(request.url).searchParams.get('jobId');
  if (!jobId) return jsonError('Choose a completed PDF export.', 400);
  const job = getDatabase()
    .prepare(
      "SELECT result_json FROM jobs WHERE id = ? AND session_id = ? AND kind = 'export' AND status = 'completed'",
    )
    .get(jobId, session.id) as { result_json: string | null } | undefined;
  if (!job?.result_json) return jsonError('The sanitised PDF is not ready to download.', 409);

  try {
    const result = JSON.parse(job.result_json) as {
      outputPath: string;
      filename: string;
      revision: number;
    };
    if (result.revision !== session.revision || session.approved_revision !== session.revision) {
      return jsonError('This export was superseded. Review and approve the current version.', 409);
    }
    const bytes = await readFile(result.outputPath);
    return new Response(bytes, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${result.filename}"`,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return jsonError(
      'The sanitised PDF is no longer available. Approve the review again to create a new export.',
      410,
    );
  }
}

export async function previewPage(
  request: Request,
  { params }: { params: Promise<{ sessionId: string; pageNumber: string }> },
) {
  noStore();
  const { sessionId, pageNumber: value } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;
  const document = getSessionDocument(session);
  if (isResponse(document)) return document;
  const pageNumber = Number(value);
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 40) {
    return jsonError('That PDF page is not available.', 404);
  }

  try {
    const preview = await readFile(join(dirname(document.source_path), `page-${pageNumber}.png`));
    return new Response(new Uint8Array(preview), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return jsonError('This page preview is not ready. Rescan the PDF and try again.', 404);
  }
}

export async function queryJob(
  request: Request,
  { params }: { params: Promise<{ sessionId: string; jobId: string }> },
) {
  noStore();
  const { sessionId, jobId } = await params;
  const session = requireSession(request, sessionId);
  if (isResponse(session)) return session;
  const job = getDatabase()
    .prepare('SELECT * FROM jobs WHERE id = ? AND session_id = ?')
    .get(jobId, session.id) as JobRow | undefined;
  if (!job) return jsonError('The requested job could not be found.', 404);

  if (job.kind === 'export') {
    let requestedRevision: number;
    try {
      requestedRevision = JSON.parse(job.input_json).revision;
    } catch {
      return jsonError('The PDF export record is invalid. Start a new session.', 410);
    }
    if (requestedRevision !== session.revision || session.approved_revision !== session.revision) {
      return jsonError('This export was superseded. Review and approve the current version.', 409);
    }
  }

  if (job.status !== 'completed' || !job.result_json) {
    return jsonSuccess({ jobId: job.id, status: job.status, error: job.error });
  }
  const result = JSON.parse(job.result_json);
  if (job.kind === 'analysis') {
    const reviews = JSON.parse(session.review_json) as Record<
      string,
      { replacement: string; status: string }
    >;
    const findings = (result.findings as Finding[]).map((finding) =>
      reviews[finding.id]
        ? {
            ...finding,
            replacement: reviews[finding.id].replacement,
            draft: reviews[finding.id].replacement,
            status: reviews[finding.id].status,
          }
        : finding,
    );
    return jsonSuccess({
      jobId: job.id,
      status: job.status,
      ...result,
      findings,
      mode: session.mode,
      revision: session.revision,
    });
  }

  return jsonSuccess({
    jobId: job.id,
    status: job.status,
    receiptId: result.receiptId,
    revision: result.revision,
    downloadUrl: `/portfolio/sanitiser/api/v1/sessions/${session.id}/export?jobId=${job.id}`,
  });
}
