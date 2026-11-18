import { ArrowRight, Check, Download, Info } from 'lucide-react';
import { Button } from '@portfolio/ui';
import type { RefObject } from 'react';
import { ErrorMessage, Eyebrow } from './workflow-chrome';

export function SuccessStep({
  error,
  exportJobId,
  receiptId,
  downloadPdfButtonRef,
  onDownloadPdf,
  onDownloadPlan,
  onRestart,
}: {
  error: string;
  exportJobId: string | null;
  receiptId: string | null;
  downloadPdfButtonRef: RefObject<HTMLButtonElement | null>;
  onDownloadPdf: () => void;
  onDownloadPlan: () => void;
  onRestart: () => void;
}) {
  return (
    <section className="success-view">
      <div className="success-icon">
        <Check aria-hidden="true" />
      </div>
      <Eyebrow centered>YOUR REVIEW IS COMPLETE</Eyebrow>
      <h1>Your PDF is ready.</h1>
      <p>
        The updated PDF contains your selected changes.
        <br />
        The uploaded original stays unchanged.
      </p>
      <ErrorMessage message={error} />
      <div className="callout">
        <Info aria-hidden="true" />
        <span>
          The output is a flattened image copy. Original text layers and document metadata are not
          carried over. Automated matching can miss details; review every page before sharing.
        </span>
      </div>
      <div className="success-actions">
        <Button
          ref={downloadPdfButtonRef}
          className="btn"
          onClick={onDownloadPdf}
          disabled={!exportJobId}
        >
          <Download aria-hidden="true" />
          Download sanitised PDF
        </Button>
        <Button variant="secondary" className="btn" onClick={onDownloadPlan}>
          <Download aria-hidden="true" />
          Download review plan
        </Button>
        <Button variant="secondary" className="btn" onClick={onRestart}>
          Start a new session <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      <p className="field-hint">
        Your original is retained until you clear this session or it expires.
      </p>
      <p className="field-hint demo-reference">Receipt: {receiptId}</p>
    </section>
  );
}
