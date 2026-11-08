import { ArrowLeft, ArrowRight, Check, Download, Info } from 'lucide-react';
import { Button } from '@portfolio/ui';
import { ErrorMessage, Eyebrow } from './workflow-chrome';
import type { WorkflowState } from '../types';

export function SuccessStep({
  state,
  onDownloadPdf,
  onDownloadPlan,
  onReview,
  onRestart,
}: {
  state: WorkflowState;
  onDownloadPdf: () => void;
  onDownloadPlan: () => void;
  onReview: () => void;
  onRestart: () => void;
}) {
  return (
    <section className="success-view">
      <div className="success-icon">
        <Check aria-hidden="true" />
      </div>
      <Eyebrow centered>ALL SET FOR THE NEXT STEP</Eyebrow>
      <h1>Demo plan approved.</h1>
      <p>
        Your review decisions are ready to download.
        <br />
        The source PDF remains unchanged.
      </p>
      <ErrorMessage message={state.error} />
      <div className="callout">
        <Info aria-hidden="true" />
        <span>
          {state.sample
            ? 'Download an updated copy of the fictional sample PDF with selected values replaced. Uploaded PDFs are not modified because their findings are simulated.'
            : 'This uploaded PDF uses simulated findings, so the prototype cannot safely apply them to the document. You can download the review plan while real PDF analysis and editing are unavailable.'}
        </span>
      </div>
      <div className="success-actions">
        <Button className="btn" onClick={onDownloadPdf} disabled={!state.sample}>
          <Download aria-hidden="true" />
          Download updated PDF
        </Button>
        <Button variant="secondary" className="btn" onClick={onDownloadPlan}>
          <Download aria-hidden="true" />
          Download review plan
        </Button>
        {state.error && (
          <Button variant="secondary" className="btn" onClick={onReview}>
            <ArrowLeft aria-hidden="true" />
            Review values
          </Button>
        )}
        <Button variant="secondary" className="btn" onClick={onRestart}>
          Start a new session <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      {!state.sample && (
        <p className="field-hint">
          Updated PDF download is available for the built-in sample only.
        </p>
      )}
      <p className="field-hint demo-reference">Demo reference: {state.receiptId}</p>
    </section>
  );
}
