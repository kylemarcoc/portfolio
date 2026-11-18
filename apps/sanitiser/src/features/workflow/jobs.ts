import 'server-only';
import { z } from 'zod';
import { inngest } from '../../server/jobs';
import { getStorage, rpc } from '../../server/db';
import { cleanupExpiredSessions } from './data';
import type { DocumentRow, JobRow } from './types';

const jobEvent = z.object({ sessionId: z.uuid(), jobId: z.uuid() });

export async function processPdfJob(sessionId: string, jobId: string) {
  const started = await rpc<
    JobRow & {
      document: DocumentRow;
      reviews: Record<string, unknown>;
      completed?: boolean;
      error?: string;
    }
  >('begin_job', sessionId, { jobId });
  if (started.completed) return;
  if (started.error) throw new Error('This PDF session or review is no longer available.');
  const storage = getStorage();
  const source = await storage.download(started.document.source_path);
  if (source.error || !source.data) throw new Error('The source PDF is unavailable.');
  const bytes = await source.data.arrayBuffer();
  const input = JSON.parse(started.input_json);
  const prefix = `${sessionId}/${started.document.id}-${jobId}-`;
  // Load the PDF/Canvas engine only when executing a job so SSR and light API
  // routes importing the workflow barrel do not resolve or trace PDF font assets.
  const { extractDocument, renderSanitisedDocument } =
    await import('../../server/integrations/pdf-engine.mjs');
  let result;
  if (started.kind === 'analysis') {
    const analysis = await extractDocument(
      bytes,
      input.mode,
      started.reviews,
      async (page: number, png: Uint8Array) => {
        const path = `${prefix}page-${page}.png`;
        const uploaded = await storage.upload(path, png, {
          contentType: 'image/png',
          upsert: true,
          cacheControl: '0',
        });
        if (uploaded.error) throw new Error('A private preview could not be saved.');
      },
    );
    result = { ...analysis, previewPrefix: `${prefix}page-` };
  } else {
    const output = await renderSanitisedDocument(bytes, input.mode, input.findings);
    const outputPath = `${prefix}sanitised.pdf`;
    const uploaded = await storage.upload(outputPath, output, {
      contentType: 'application/pdf',
      upsert: true,
      cacheControl: '0',
    });
    if (uploaded.error) throw new Error('The sanitised PDF could not be saved.');
    result = {
      outputPath,
      filename: `sanitised-${input.filename}`,
      receiptId: jobId,
      revision: input.revision,
    };
  }
  const completed = await rpc<{ completed?: boolean; error?: string }>('complete_job', sessionId, {
    jobId,
    result,
  });
  if (!completed.completed)
    throw new Error('This PDF session or review changed during processing.');
  // Leave private partial artifacts for expiry cleanup. Deleting here after an
  // uncertain database response could remove an export that actually committed.
}

export const pdfJob = inngest.createFunction(
  {
    id: 'process-pdf',
    triggers: [{ event: 'sanitiser/pdf.requested' }],
    retries: 2,
    concurrency: { limit: 1 },
    onFailure: async ({ event }) => {
      const parsed = jobEvent.safeParse(event.data.event.data);
      if (parsed.success)
        await rpc('fail_job', parsed.data.sessionId, { jobId: parsed.data.jobId });
    },
  },
  async ({ event, step }) => {
    const { sessionId, jobId } = jobEvent.parse(event.data);
    // Findings, source text, and PDFs stay in Supabase; neither events nor durable
    // step results contain document content.
    await step.run('process-and-persist', async () => {
      await processPdfJob(sessionId, jobId);
      return { jobId };
    });
    return { jobId };
  },
);

export const sessionCleanup = inngest.createFunction(
  {
    id: 'cleanup-private-sessions',
    triggers: [{ cron: '*/5 * * * *' }],
    concurrency: { limit: 1 },
    retries: 2,
  },
  async ({ step }) => {
    await step.run('delete-expired-private-files', cleanupExpiredSessions);
    return { cleaned: true };
  },
);
