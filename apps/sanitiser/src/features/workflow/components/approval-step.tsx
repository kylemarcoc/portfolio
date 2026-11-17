import { ArrowLeft, ArrowRight, Info, ShieldCheck } from 'lucide-react';
import { Button, Card, Container } from '@portfolio/ui';
import { ErrorMessage, Eyebrow, SessionBar, Spinner } from './workflow-chrome';
import type { WorkflowState } from '../types';

export function ApprovalStep({
  state,
  onBack,
  onConfirmationChange,
  onApprove,
}: {
  state: WorkflowState;
  onBack: () => void;
  onConfirmationChange: (value: boolean) => void;
  onApprove: () => void;
}) {
  const selected = state.findings.filter((finding) => finding.status === 'selected');
  const excluded = state.findings.filter((finding) => finding.status === 'excluded').length;
  const unselected = state.findings.filter((finding) => finding.status === 'unselected').length;

  return (
    <Container className="setup">
      <SessionBar state={state} />
      <div className="setup-intro">
        <Eyebrow centered>ONE LAST LOOK</Eyebrow>
        <h1>Ready for your approval.</h1>
        <p>Check each proposed change before creating the updated PDF.</p>
      </div>
      <ErrorMessage message={state.error} />
      <div className="approval-layout">
        <Card className="panel approval-card" style={{ margin: 0 }}>
          <h2>Changes to this PDF</h2>
          <p>
            {state.file?.name} | {state.mode}
          </p>
          <div className="summary-grid">
            <div>
              <strong>{selected.length}</strong>
              <span>Selected</span>
            </div>
            <div>
              <strong>{excluded}</strong>
              <span>Excluded</span>
            </div>
            <div>
              <strong>{unselected}</strong>
              <span>Unselected</span>
            </div>
          </div>
          {state.findings.length ? (
            state.findings.map((finding) => (
              <div className="approval-item" key={finding.id}>
                <span className="category-dot" aria-hidden="true" />
                <div>
                  <strong>{finding.value}</strong>
                  <small>
                    {finding.type} | Page {finding.page} | {finding.status}
                  </small>
                </div>
                <span className="replacement">
                  {finding.status === 'selected'
                    ? state.mode === 'redaction'
                      ? 'Black bar'
                      : finding.replacement
                    : finding.status === 'excluded'
                      ? 'Keep original'
                      : 'Unselected'}
                </span>
              </div>
            ))
          ) : (
            <div className="empty-state">
              No text matches were found. This does not mean the PDF is free of personal
              information. Review every page before sharing.
            </div>
          )}
          <Button
            variant="secondary"
            className="btn btn-text back-review"
            onClick={onBack}
            disabled={state.busy}
          >
            <ArrowLeft aria-hidden="true" />
            Back to findings
          </Button>
        </Card>
        <Card className="panel approval-card" style={{ margin: 0 }}>
          <span className="mode-icon">
            <ShieldCheck aria-hidden="true" />
          </span>
          <h2>Your review matters.</h2>
          <p>
            {unselected
              ? `${unselected} finding${unselected === 1 ? ' is' : 's are'} unselected. Acknowledge them below or go back to review.`
              : 'Confirm the selected changes before creating the PDF.'}
          </p>
          <div className="callout">
            <Info aria-hidden="true" />
            <span>
              The export is a flattened image copy. Automatic text matching can miss personal
              information, especially in scanned pages. Review every page before sharing.
            </span>
          </div>
          <label className="check-label">
            <input
              type="checkbox"
              checked={state.confirmed}
              onChange={(event) => onConfirmationChange(event.target.checked)}
              disabled={state.busy}
            />
            <span>
              I have checked the full PDF and approve the selected changes.
              {unselected ? ' I acknowledge the unselected findings.' : ''}
            </span>
          </label>
          <Button
            className="btn full-width"
            onClick={onApprove}
            disabled={!state.confirmed || state.busy}
          >
            {state.busy ? (
              <>
                <Spinner /> Creating sanitised PDF...
              </>
            ) : (
              <>
                Approve and create PDF <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </Card>
      </div>
    </Container>
  );
}
