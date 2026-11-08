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
        <p>Check the proposed changes and confirm the demo review plan.</p>
      </div>
      <ErrorMessage message={state.error} />
      <div className="approval-layout">
        <Card className="panel approval-card" style={{ margin: 0 }}>
          <h2>The details, taken care of.</h2>
          <p>
            {state.file?.name} · {state.mode}
          </p>
          <div className="summary-grid">
            <div>
              <strong>{selected.length}</strong>
              <span>To {state.mode === 'redaction' ? 'redact' : 'anonymise'}</span>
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
                <span className="category-dot" />
                <div>
                  <strong>{finding.value}</strong>
                  <small>
                    {finding.type} · Page 1 · {finding.status}
                  </small>
                </div>
                <span className="replacement">
                  {finding.status === 'selected'
                    ? finding.replacement
                    : finding.status === 'excluded'
                      ? 'Keep original'
                      : 'Unselected'}
                </span>
              </div>
            ))
          ) : (
            <div className="empty-state">
              No sample findings were returned. This does not establish that a real PDF is free of
              sensitive information.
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
          <h2>You’re in control.</h2>
          <p>
            {unselected
              ? `${unselected} finding${unselected === 1 ? ' is' : 's are'} unselected. Return to the review page or acknowledge them below.`
              : 'Your proposed changes are ready for a final check.'}
          </p>
          <div className="callout">
            <Info aria-hidden="true" />
            <span>
              Approval creates a review plan. The updated PDF export applies selected values to the
              fictional sample only; it does not sanitise uploaded documents or certify a
              safe-to-share file.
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
              I have checked the proposed changes
              {unselected ? ', including unselected findings,' : ''} and approve this demo plan.
            </span>
          </label>
          <Button
            className="btn full-width"
            onClick={onApprove}
            disabled={!state.confirmed || state.busy}
          >
            {state.busy ? (
              <>
                <Spinner /> Approving…
              </>
            ) : (
              <>
                Approve demo plan <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </Card>
      </div>
    </Container>
  );
}
