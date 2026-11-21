import 'server-only';
import { unstable_noStore as noStore } from 'next/cache';
import { getJob, getSessionDocument, latestAnalysis, reloadSession, requireSession } from './data';
import { getStorage } from '../../server/db';
import { jobSchema } from './schemas';
import type { Finding } from './types';
import { jsonError, jsonSuccess, isResponse } from '../../lib/http-responses';

export async function exportPdf(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  noStore();
  try {
    const { sessionId } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const jobId = new URL(request.url).searchParams.get('jobId');
    if (!jobId || !jobSchema.shape.jobId.safeParse(jobId).success)
      return jsonError('Choose a completed PDF export.', 400);
    const job = await getJob(session.id, jobId);
    if (!job || job.kind !== 'export' || job.status !== 'completed' || !job.result_json)
      return jsonError('The sanitised PDF is not ready to download.', 409);
    const result = JSON.parse(job.result_json);
    if (result.revision !== session.revision || session.approved_revision !== session.revision)
      return jsonError('This export was superseded. Review and approve the current version.', 409);
    const signed = await getStorage().createSignedUrl(result.outputPath, 60, {
      download: result.filename,
    });
    if (signed.error) return jsonError('The sanitised PDF is no longer available.', 410);
    return jsonSuccess({ url: signed.data.signedUrl });
  } catch {
    return jsonError('The sanitised PDF could not be prepared. Please try again.', 503);
  }
}

export async function previewPage(
  request: Request,
  { params }: { params: Promise<{ sessionId: string; pageNumber: string }> },
) {
  noStore();
  try {
    const { sessionId, pageNumber: value } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const document = await getSessionDocument(session);
    if (isResponse(document)) return document;
    const pageNumber = Number(value);
    const analysis = await latestAnalysis(session.id, document.id);
    const result = analysis?.result_json ? JSON.parse(analysis.result_json) : null;
    if (!result || !Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > result.pageCount)
      return jsonError('That PDF page is not available. Rescan the PDF and try again.', 404);
    const signed = await getStorage().createSignedUrl(
      `${result.previewPrefix}${pageNumber}.png`,
      60,
    );
    if (signed.error) return jsonError('This page preview is not ready.', 404);
    return jsonSuccess({ url: signed.data.signedUrl });
  } catch {
    return jsonError('This page preview could not be loaded. Please try again.', 503);
  }
}

export async function queryJob(
  request: Request,
  { params }: { params: Promise<{ sessionId: string; jobId: string }> },
) {
  noStore();
  try {
    const { sessionId, jobId } = await params;
    const session = await requireSession(request, sessionId);
    if (isResponse(session)) return session;
    const job = await getJob(session.id, jobId);
    if (!job) return jsonError('The requested job could not be found.', 404);
    if (
      job.kind === 'export' &&
      (JSON.parse(job.input_json).revision !== session.revision ||
        session.approved_revision !== session.revision)
    )
      return jsonError('This export was superseded. Review and approve the current version.', 409);
    if (job.status !== 'completed' || !job.result_json)
      return jsonSuccess({ jobId: job.id, status: job.status, error: job.error });
    const result = JSON.parse(job.result_json);
    if (job.kind === 'analysis') {
      // Analysis can complete after the first session read but before the job
      // read. Reload its revision so the returned findings can be reviewed.
      const currentSession = await reloadSession(session.id);
      if (!currentSession)
        return jsonError('Session expired. Start a new session to continue.', 401);
      const reviews = JSON.parse(currentSession.review_json);
      const findings = (result.findings as Finding[]).map((finding) =>
        reviews[finding.id]
          ? { ...finding, ...reviews[finding.id], draft: reviews[finding.id].replacement }
          : finding,
      );
      return jsonSuccess({
        jobId: job.id,
        status: job.status,
        findings,
        pageCount: result.pageCount,
        pageSizes: result.pageSizes,
        warnings: result.warnings,
        mode: currentSession.mode,
        revision: currentSession.revision,
      });
    }
    return jsonSuccess({
      jobId: job.id,
      status: job.status,
      receiptId: result.receiptId,
      revision: result.revision,
      downloadUrl: `/portfolio/sanitiser/api/v1/sessions/${session.id}/export?jobId=${job.id}`,
    });
  } catch {
    return jsonError('The job status could not be loaded. Please try again.', 503);
  }
}
