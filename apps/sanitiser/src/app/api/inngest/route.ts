import { serve } from 'inngest/next';
import { inngest } from '../../../server/jobs';
import { pdfJob, sessionCleanup } from '../../../features/workflow/jobs';

export const runtime = 'nodejs';
export const maxDuration = 300;
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [pdfJob, sessionCleanup],
  servePath: '/portfolio/sanitiser/api/inngest/',
});
