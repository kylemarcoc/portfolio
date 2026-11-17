import { PenLine, Repeat2 } from 'lucide-react';
import { Button, Container, Footer, Header, Link } from '@portfolio/ui';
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
  return <div className={'eyebrow' + (centered ? ' centered' : '')}>{children}</div>;
}

export function SessionBar({ state }: { state: WorkflowState }) {
  return (
    <div className="session-bar">
      <span>
        PRIVATE SESSION <code>{state.sessionId}</code>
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
              s<span>&#10035;</span>
            </span>
            sanitiser<span className="brand-dot">.</span>
          </Link>
          <div className="header-right">
            <span className="prototype-label">PRIVATE PDF SESSION</span>
            <span className="avatar" aria-label="Temporary session">
              PDF
            </span>
          </div>
        </Container>
      </Header>
    </>
  );
}

export function WorkflowFooter({
  sessionAvailable,
  busy,
  onDeleteSession,
}: {
  sessionAvailable: boolean;
  busy: boolean;
  onDeleteSession: () => void;
}) {
  return (
    <Footer className="app-footer">
      <span>
        <span className="status-dot" aria-hidden="true" />
        Clear this session before leaving. Access expires after one inactive hour; temporary files
        are cleaned up automatically.
      </span>
      {sessionAvailable && (
        <Button
          variant="secondary"
          className="btn btn-text"
          onClick={onDeleteSession}
          disabled={busy}
        >
          Clear session and files
        </Button>
      )}
      <span>Thoughtfully shared. Carefully protected.</span>
    </Footer>
  );
}
