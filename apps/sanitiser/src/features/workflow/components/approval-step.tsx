import { ArrowLeft, ArrowRight, Info, ShieldCheck } from 'lucide-react';
import { Button, Card, Container } from '@portfolio/ui';
import { ErrorMessage, Eyebrow, SessionBar, Spinner } from './workflow-chrome';
import { formatFindingReplacementLabel, summarizeFindings } from '../workflow-helpers';
import type { Finding, SanitisationMode } from '../types';

export function ApprovalStep({
  sessionId,
  mode,
  filename,
  findings,
  confirmed,
  busy,
  error,
  onBack,
  onConfirmationChange,
  onApprove,
}: {
  sessionId: string | null;
  mode: SanitisationMode;
  filename: string | null;
  findings: readonly Finding[];
  confirmed: boolean;
  busy: boolean;
  error: string;
  onBack: () => void;
  onConfirmationChange: (value: boolean) => void;
  onApprove: () => void;
}) {
  const { selected, excluded, unselected } = summarizeFindings(findings);

  return (
    <Container className="setup">
      <SessionBar sessionId={sessionId} mode={mode} />
      <div className="setup-intro">
        <Eyebrow centered>ONE LAST LOOK</Eyebrow>
        <h1>Ready for your approval.</h1>
        <p>Check each proposed change before creating the updated PDF.</p>
      </div>
      <ErrorMessage message={error} />
      <div className="approval-layout">
        <Card className="panel approval-card" style={{ margin: 0 }}>
          <h2>Changes to this PDF</h2>
          <p>
            {filename} | {mode}
          </p>
          <div className="summary-grid">
            <div>
              <strong>{selected}</strong>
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
          {findings.length ? (
            findings.map((finding) => (
              <div className="approval-item" key={finding.id}>
                <span className="category-dot" aria-hidden="true" />
                <div>
                  <strong>{finding.value}</strong>
                  <small>
                    {finding.type} | Page {finding.page} | {finding.status}
                  </small>
                </div>
                <span className="replacement">{formatFindingReplacementLabel(finding, mode)}</span>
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
            disabled={busy}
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
              checked={confirmed}
              onChange={(event) => onConfirmationChange(event.target.checked)}
              disabled={busy}
            />
            <span>
              I have checked the full PDF and approve the selected changes.
              {unselected ? ' I acknowledge the unselected findings.' : ''}
            </span>
          </label>
          <Button className="btn full-width" onClick={onApprove} disabled={!confirmed || busy}>
            {busy ? (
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
