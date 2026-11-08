import { PenLine, Repeat2 } from 'lucide-react';
import { Container, Footer, Header, Link } from '@portfolio/ui';
import type { ReactNode } from 'react';
import type { WorkflowState } from '../types';

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

export function ErrorMessage({ message }: { message: string }) {
  return message ? (
    <div className="error" role="alert">
      {message}
    </div>
  ) : null;
}

export function Eyebrow({
  children,
  centered = false,
}: {
  children: ReactNode;
  centered?: boolean;
}) {
  return <div className={`eyebrow${centered ? ' centered' : ''}`}>{children}</div>;
}

export function SessionBar({ state }: { state: WorkflowState }) {
  return (
    <div className="session-bar">
      <span>
        DEMO SESSION <code>{state.sessionId}</code>
      </span>
      <span className="pill green">
        {state.mode === 'redaction' ? (
          <PenLine aria-hidden="true" />
        ) : (
          <Repeat2 aria-hidden="true" />
        )}
        {state.mode === 'redaction' ? 'Redaction' : 'Anonymisation'}
      </span>
    </div>
  );
}

export function WorkflowHeader() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header className="app-header">
        <Container
          className="header-content"
          style={{ marginBlock: 0, paddingBlock: 0, maxWidth: 'none' }}
        >
          <Link className="brand" href="/portfolio/sanitiser/" aria-label="Sanitiser home">
            <span className="brand-mark" aria-hidden="true">
              s<span>✳</span>
            </span>
            sanitiser<span className="brand-dot">.</span>
          </Link>
          <div className="header-right">
            <span className="prototype-label">INTERACTIVE PROTOTYPE</span>
            <span className="avatar" aria-label="Demo workspace">
              DW
            </span>
          </div>
        </Container>
      </Header>
    </>
  );
}

export function WorkflowFooter({
  failNext,
  emptyNext,
  onFailNextChange,
  onEmptyNextChange,
}: {
  failNext: boolean;
  emptyNext: boolean;
  onFailNextChange: (value: boolean) => void;
  onEmptyNextChange: (value: boolean) => void;
}) {
  return (
    <Footer className="app-footer">
      <span>
        <span className="status-dot" />
        Local demo · files stay in this browser
      </span>
      <details className="demo-controls">
        <summary>Demo controls</summary>
        <div className="demo-options">
          <label>
            <input
              type="checkbox"
              checked={failNext}
              onChange={(event) => onFailNextChange(event.target.checked)}
            />
            Fail the next simulated request
          </label>
          <label>
            <input
              type="checkbox"
              checked={emptyNext}
              onChange={(event) => onEmptyNextChange(event.target.checked)}
            />
            Return no findings on the next scan
          </label>
          <p>
            Session, upload, analysis and approval calls are simulated. No backend is connected.
          </p>
        </div>
      </details>
      <span>Thoughtfully shared. Carefully protected.</span>
    </Footer>
  );
}
