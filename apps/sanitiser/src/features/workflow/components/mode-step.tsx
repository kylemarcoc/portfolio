import {
  ArrowRight,
  Check,
  FileText,
  LockKeyhole,
  PenLine,
  Repeat2,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import { Button, Card, Container } from '@portfolio/ui';
import { ErrorMessage, Eyebrow, Spinner } from './workflow-chrome';
import type { SanitisationMode, WorkflowState } from '../types';

export function ModeStep({
  state,
  onModeChange,
  onCreate,
}: {
  state: WorkflowState;
  onModeChange: (mode: SanitisationMode) => void;
  onCreate: (withSample: boolean) => void;
}) {
  return (
    <Container className="setup">
      <div className="setup-intro">
        <Eyebrow centered>SHARE THE DOCUMENT. KEEP THE PRIVACY.</Eyebrow>
        <h1>
          A little less sensitive.
          <br />A lot more shareable.
        </h1>
        <p>
          Make room for collaboration, without the sensitive details.
          <br />
          Choose how you’d like to sanitise your document.
        </p>
      </div>
      <ErrorMessage message={state.error} />
      <fieldset className="mode-grid" disabled={state.busy}>
        <legend className="sr-only">Select a sanitisation mode</legend>
        <Card className="mode-card" style={{ marginBlock: 0 }}>
          <label className="mode-choice">
            <input
              type="radio"
              name="mode"
              value="anonymisation"
              checked={state.mode === 'anonymisation'}
              onChange={() => onModeChange('anonymisation')}
            />
            <span className="mode-icon">
              <Repeat2 aria-hidden="true" />
            </span>
            <h2>Anonymisation</h2>
            <p>
              Replace sensitive details with consistent placeholders.
              <br />
              Keep the context, protect the identity.
            </p>
            <span className="example">
              <span className="example-original">Amelia Bennett</span>
              <ArrowRight aria-hidden="true" />
              <span className="example-result">[PERSON_01]</span>
            </span>
            <span className="mode-note">
              <FileText aria-hidden="true" />
              Useful for research, testing and collaboration
            </span>
          </label>
        </Card>
        <Card className="mode-card" style={{ marginBlock: 0 }}>
          <label className="mode-choice">
            <input
              type="radio"
              name="mode"
              value="redaction"
              checked={state.mode === 'redaction'}
              onChange={() => onModeChange('redaction')}
            />
            <span className="mode-icon">
              <PenLine aria-hidden="true" />
            </span>
            <h2>Redaction</h2>
            <p>
              Remove sensitive details from the document.
              <br />
              Leave a clear black mark in their place.
            </p>
            <span className="example">
              <span className="example-original">Amelia Bennett</span>
              <ArrowRight aria-hidden="true" />
              <span className="redacted-example" role="img" aria-label="Blacked out text" />
            </span>
            <span className="mode-note">
              <ShieldCheck aria-hidden="true" />
              Useful for external sharing and disclosure
            </span>
          </label>
        </Card>
      </fieldset>
      <div className="setup-actions">
        <Button
          variant="secondary"
          className="btn btn-text"
          onClick={() => onCreate(true)}
          disabled={state.busy}
        >
          <FileText aria-hidden="true" />
          Try with a sample PDF
        </Button>
        <Button className="btn" onClick={() => onCreate(false)} disabled={state.busy}>
          {state.busy ? (
            <>
              <Spinner /> Creating private session…
            </>
          ) : (
            <>
              Continue with {state.mode} <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
      <div className="trust-strip">
        <span>
          <LockKeyhole aria-hidden="true" />
          Private temporary PDF storage
        </span>
        <span>
          <ScanLine aria-hidden="true" />
          Review every finding
        </span>
        <span>
          <Check aria-hidden="true" />
          You’re in control
        </span>
      </div>
    </Container>
  );
}
