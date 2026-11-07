'use client';

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileText,
  Info,
  LockKeyhole,
  MapPin,
  Minus,
  PenLine,
  Plus,
  RefreshCw,
  Repeat2,
  ScanLine,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  Button,
  Card,
  Container,
  FileUpload,
  Footer,
  Header,
  Link,
  Text,
  TextArea,
  TextInput,
  ToastProvider,
  useToast,
} from '@portfolio/ui';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { sampleFindings, type SampleFinding } from '../../data/sampleFindings';
import { createSamplePdf } from './samplePdf';

type SanitisationMode = 'anonymisation' | 'redaction';
type FindingStatus = 'selected' | 'unselected' | 'excluded';
type Finding = SampleFinding & {
  replacement: string;
  draft: string;
  status: FindingStatus;
};

type WorkflowState = {
  step: number;
  mode: SanitisationMode;
  sessionId: string | null;
  file: File | null;
  fileId: string | null;
  fileUrl: string | null;
  sample: boolean;
  findings: Finding[];
  selected: string | null;
  filter: 'all' | 'unselected';
  query: string;
  error: string;
  busy: boolean;
  zoom: number;
  nativeViewer: boolean;
  confirmed: boolean;
  approved: boolean;
  receiptId: string | null;
};

const initialState: WorkflowState = {
  step: 0,
  mode: 'anonymisation',
  sessionId: null,
  file: null,
  fileId: null,
  fileUrl: null,
  sample: false,
  findings: [],
  selected: null,
  filter: 'all',
  query: '',
  error: '',
  busy: false,
  zoom: 100,
  nativeViewer: false,
  confirmed: false,
  approved: false,
  receiptId: null,
};

const steps = ['Choose mode', 'Upload document', 'Review findings', 'Approval'];
const maximumPdfSize = 20 * 1024 * 1024;
const simulatedRequestError =
  'The simulated request failed. Your work is still here. Please try again.';

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

function ErrorMessage({ message }: { message: string }) {
  return message ? (
    <div className="error" role="alert">
      {message}
    </div>
  ) : null;
}

function Eyebrow({ children, centered = false }: { children: ReactNode; centered?: boolean }) {
  return <div className={`eyebrow${centered ? ' centered' : ''}`}>{children}</div>;
}

function SessionBar({ state }: { state: WorkflowState }) {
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

function WorkflowHeader() {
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

function WorkflowFooter({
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

function ModeStep({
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
              <span className="redacted-example" aria-label="Blacked out text" />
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
              <Spinner /> Creating demo session…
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
          Local file preview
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

function UploadStep({
  state,
  dragging,
  onFile,
  onDrop,
  onDragOver,
  onDragLeave,
  onRemove,
  onBrowse,
  onLoadSample,
  onBack,
  onAnalyse,
  inputRef,
}: {
  state: WorkflowState;
  dragging: boolean;
  onFile: (file: File | undefined) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onRemove: () => void;
  onBrowse: () => void;
  onLoadSample: () => void;
  onBack: () => void;
  onAnalyse: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  if (state.busy && state.fileId) {
    return (
      <section className="loading-view" aria-busy="true">
        <Spinner />
        <Eyebrow centered>GETTING THE DETAILS RIGHT</Eyebrow>
        <h1>Looking a little closer.</h1>
        <p>
          Simulating document analysis and collecting findings.
          <br />
          You’ll review them before anything is approved.
        </p>
        <div className="loading-track">
          <span />
        </div>
        <span className="field-hint">{state.file?.name} · demo analysis</span>
      </section>
    );
  }

  return (
    <Container className="setup upload-shell">
      <SessionBar state={state} />
      <div className="setup-intro">
        <Eyebrow centered>A FRESH START FOR YOUR DOCUMENT</Eyebrow>
        <h1>Let’s bring your PDF in.</h1>
        <p>Upload a document, then take a closer look at the details that need your attention.</p>
      </div>
      <ErrorMessage message={state.error} />
      <div
        className={`dropzone${dragging ? ' dragging' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <span className="upload-symbol">
          <Upload aria-hidden="true" />
        </span>
        <h2>Drop your PDF right here</h2>
        <p>or choose a file from your device</p>
        <Button variant="secondary" className="btn" onClick={onBrowse} disabled={state.busy}>
          <Plus aria-hidden="true" />
          Browse files
        </Button>
        <FileUpload
          ref={inputRef}
          className="sr-only"
          accept=".pdf,application/pdf"
          aria-label="Choose a PDF document"
          disabled={state.busy}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            onFile(file);
          }}
        />
        <div className="file-note">PDF documents only · up to 20 MB</div>
      </div>
      {state.file && (
        <Card className="file-card" style={{ marginBlockEnd: 0 }}>
          <span className="file-icon">
            <FileText aria-hidden="true" />
          </span>
          <div className="file-name">
            <strong>{state.file.name}</strong>
            <span>
              {formatSize(state.file.size)} · {state.sample ? 'Sample document' : 'Local preview'} ·
              Ready to analyse
            </span>
          </div>
          <Button
            variant="secondary"
            size="icon"
            className="icon-btn"
            style={{ marginBlock: 0, padding: 0 }}
            onClick={onRemove}
            aria-label="Remove selected PDF"
            disabled={state.busy}
          >
            <X aria-hidden="true" />
          </Button>
        </Card>
      )}
      <div className="callout">
        <Info aria-hidden="true" />
        <span>
          This is a local prototype. Your PDF is not uploaded to a server. Findings are sample data
          and are not extracted from your document.
        </span>
      </div>
      <div className="setup-actions">
        <Button variant="secondary" className="btn btn-text" onClick={onBack} disabled={state.busy}>
          <ArrowLeft aria-hidden="true" />
          Change mode
        </Button>
        <Button
          className="btn"
          data-action="analyse"
          onClick={onAnalyse}
          disabled={!state.file || state.busy}
        >
          {state.busy ? (
            <>
              <Spinner /> Simulating upload…
            </>
          ) : (
            <>
              Upload &amp; analyse <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
      {!state.file && (
        <div className="sample-file-action">
          <Button variant="secondary" className="btn btn-text" onClick={onLoadSample}>
            Use the sample PDF instead
          </Button>
        </div>
      )}
    </Container>
  );
}

function FindingMark({
  id,
  finding,
  mode,
  selected,
  onSelect,
}: {
  id: string;
  finding: Finding | undefined;
  mode: SanitisationMode;
  selected: boolean;
  onSelect: () => void;
}) {
  if (!finding) return <span>{sampleFindings.find((item) => item.id === id)?.value}</span>;
  const applied = finding.status === 'selected';
  const redacted = applied && mode === 'redaction';
  const anonymised = applied && mode === 'anonymisation';
  const excluded = finding.status === 'excluded';
  const visibleValue = redacted
    ? '[REDACTED]'
    : anonymised
      ? finding.anonymisationValue
      : finding.value;
  const accessibleName = redacted
    ? `Select redacted ${finding.type}`
    : `Review ${finding.type}: ${visibleValue}`;

  return (
    <button
      type="button"
      className={`mark${selected ? ' selected' : ''}${applied ? ' applied' : ''}${redacted ? ' redacted' : ''}${excluded ? ' excluded' : ''}`}
      aria-label={accessibleName}
      aria-pressed={selected}
      onClick={onSelect}
    >
      {visibleValue}
    </button>
  );
}

function SamplePaper({
  state,
  onFindingSelect,
}: {
  state: WorkflowState;
  onFindingSelect: (id: string) => void;
}) {
  const getFinding = (id: string) => state.findings.find((finding) => finding.id === id);
  const mark = (id: string) => (
    <FindingMark
      id={id}
      finding={getFinding(id)}
      mode={state.mode}
      selected={getFinding(id)?.id === state.selected}
      onSelect={() => onFindingSelect(id)}
    />
  );

  return (
    <article
      className="paper"
      style={{ zoom: state.zoom / 100 }}
      aria-label="Interactive sample PDF page"
    >
      <div className="paper-header">
        <div className="paper-logo">
          northbrook<span>.</span>
          <small>ADVISORY &amp; PARTNERS</small>
        </div>
        <span className="paper-confidential">Sample · Confidential</span>
      </div>
      <h2>Client engagement letter</h2>
      <div className="paper-subtitle">PRIVATE &amp; CONFIDENTIAL · 06 NOVEMBER 2026</div>
      <h3>01 / An introduction</h3>
      <p>
        Thank you for choosing Northbrook Advisory. This letter outlines our proposed engagement and
        records the client information supplied for our initial consultation.
      </p>
      <h3>02 / Client details</h3>
      <table aria-label="Sample client details">
        <tbody>
          <tr>
            <td>Full name</td>
            <td>{mark('name')}</td>
          </tr>
          <tr>
            <td>Email address</td>
            <td>{mark('email')}</td>
          </tr>
          <tr>
            <td>Telephone</td>
            <td>{mark('phone')}</td>
          </tr>
          <tr>
            <td>Postal address</td>
            <td>{mark('address')}</td>
          </tr>
          <tr>
            <td>Client reference</td>
            <td>{mark('reference')}</td>
          </tr>
          <tr>
            <td>Date of birth</td>
            <td>{mark('birth')}</td>
          </tr>
        </tbody>
      </table>
      <h3>03 / Scope of engagement</h3>
      <p>
        We will prepare an independent assessment and provide recommendations based on the
        information made available to us. All working materials will be treated as confidential.
      </p>
      <p>
        Please review the details above before this document is shared with anyone outside the
        engagement team.
      </p>
      <div className="paper-footer">
        <span>NORTHBROOK ADVISORY · FICTIONAL SAMPLE DOCUMENT</span>
        <span>01</span>
      </div>
    </article>
  );
}

function FindingEditor({
  state,
  finding,
  fieldError,
  onDraftChange,
  replacementRef,
  onToggleSelection,
  onExclude,
}: {
  state: WorkflowState;
  finding: Finding | undefined;
  fieldError: string;
  replacementRef: RefObject<HTMLTextAreaElement | null>;
  onDraftChange: (value: string) => void;
  onToggleSelection: (event: FormEvent<HTMLFormElement>) => void;
  onExclude: () => void;
}) {
  if (!finding) {
    return (
      <>
        <div className="panel-heading">
          <h2>Finding details</h2>
          <ScanLine aria-hidden="true" />
        </div>
        <div className="empty-state">
          <ScanLine aria-hidden="true" />
          <strong>Nothing selected.</strong>
          Select a finding to review its value and location.
        </div>
      </>
    );
  }
  const position = state.findings.indexOf(finding) + 1;
  const fieldLabel = state.mode === 'redaction' ? 'Redaction value' : 'Anonymisation value';

  return (
    <>
      <div className="panel-heading">
        <h2>Finding details</h2>
        <span className="count">
          {position} of {state.findings.length}
        </span>
      </div>
      <form className="editor-body" onSubmit={onToggleSelection}>
        <div className="editor-category">
          <span className="category-dot" />
          {finding.type}
        </div>
        <div className="field">
          <span className="field-label">Selection</span>
          <div className="editor-status-actions">
            <Button
              type="submit"
              variant={finding.status === 'selected' ? 'primary' : 'secondary'}
              className="btn"
              aria-describedby="selection-hint"
              aria-pressed={finding.status === 'selected'}
              disabled={state.busy}
            >
              {finding.status === 'selected' ? 'Selected' : 'Unselected'}
            </Button>
            <Button
              type="button"
              variant={finding.status === 'excluded' ? 'primary' : 'secondary'}
              className="btn"
              data-action="exclude-finding"
              onClick={onExclude}
              aria-describedby="selection-hint"
              aria-pressed={finding.status === 'excluded'}
              disabled={state.busy}
            >
              {finding.status === 'excluded' ? 'Excluded' : 'Exclude'}
            </Button>
          </div>
          <p className="field-hint" id="selection-hint">
            Save edits and toggle Selected or Unselected. Selected applies the saved value in the
            interactive sample preview; Unselected shows the original. Excluded keeps the original
            in the plan.
          </p>
        </div>
        <div className="field">
          <span className="field-label">Original value</span>
          <div className="original-value">{finding.value}</div>
        </div>
        <div className="field">
          <Text as="label" htmlFor="replacement">
            {fieldLabel}
          </Text>
          <TextArea
            ref={replacementRef}
            id="replacement"
            value={finding.draft}
            maxLength={120}
            aria-describedby={
              fieldError ? 'replacement-hint replacement-error' : 'replacement-hint'
            }
            aria-invalid={Boolean(fieldError)}
            disabled={state.busy}
            onChange={(event) => onDraftChange(event.target.value)}
          />
          {fieldError && (
            <p className="field-validation" id="replacement-error">
              {fieldError}
            </p>
          )}
          <p className="field-hint" id="replacement-hint">
            Saved as the {state.mode === 'redaction' ? 'redaction' : 'anonymisation'} value.
            Selecting this finding {state.mode === 'redaction' ? 'masks' : 'replaces'} it in the
            interactive sample preview. The updated PDF download applies it to the built-in sample
            only.
          </p>
        </div>
        <div className="field">
          <span className="field-label">Location in document</span>
          <div className="location">
            <MapPin aria-hidden="true" />
            <span>
              Page 1
              <small>
                {finding.line}
                {state.sample ? '' : ' · sample location'}
              </small>
            </span>
          </div>
          <div className="confidence-row">
            <span>Sample detection confidence</span>
            <strong>{finding.confidence}%</strong>
          </div>
          <div className="confidence-track">
            <span style={{ width: `${finding.confidence}%` }} />
          </div>
        </div>
      </form>
      <div className="editor-note">
        <Info aria-hidden="true" />
        <span>
          Selected findings apply their saved value in the interactive sample preview. Unselected
          and excluded findings show the original. The original file stays unchanged; updated-PDF
          export is for the built-in sample only.
        </span>
      </div>
    </>
  );
}

function ReviewStep({
  state,
  hasUnsaved,
  fieldError,
  replacementRef,
  onSearchChange,
  onFilterChange,
  onSelectFinding,
  onDraftChange,
  onToggleSelection,
  onExclude,
  onBack,
  onRescan,
  onProceed,
  onZoom,
  onToggleViewer,
}: {
  state: WorkflowState;
  hasUnsaved: boolean;
  fieldError: string;
  replacementRef: RefObject<HTMLTextAreaElement | null>;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: 'all' | 'unselected') => void;
  onSelectFinding: (id: string) => void;
  onDraftChange: (value: string) => void;
  onToggleSelection: (event: FormEvent<HTMLFormElement>) => void;
  onExclude: () => void;
  onBack: () => void;
  onRescan: () => void;
  onProceed: () => void;
  onZoom: (direction: -1 | 1) => void;
  onToggleViewer: () => void;
}) {
  const selected = state.findings.filter((finding) => finding.status === 'selected').length;
  const excluded = state.findings.filter((finding) => finding.status === 'excluded').length;
  const unselected = state.findings.filter((finding) => finding.status === 'unselected').length;
  const filteredFindings = state.findings.filter(
    (finding) =>
      (state.filter !== 'unselected' || finding.status === 'unselected') &&
      `${finding.value} ${finding.type}`.toLowerCase().includes(state.query.toLowerCase()),
  );
  const selectedFinding = state.findings.find((finding) => finding.id === state.selected);

  return (
    <Container size="full" className="workspace" style={{ marginBlock: 0 }}>
      <div className="workspace-heading">
        <div>
          <Eyebrow>A SECOND LOOK, BEFORE YOU SHARE</Eyebrow>
          <h1>Review findings</h1>
          <p>
            {state.findings.length} sample findings. Take a look, make it yours, then move forward.
          </p>
        </div>
        <div className="workspace-meta">
          <code>{state.sessionId}</code>
          <span className="pill green">
            {state.mode === 'redaction' ? (
              <PenLine aria-hidden="true" />
            ) : (
              <Repeat2 aria-hidden="true" />
            )}
            {state.mode === 'redaction' ? 'Redaction' : 'Anonymisation'}
          </span>
        </div>
      </div>
      <div className="review-banner">
        <Info aria-hidden="true" />
        <span>
          {state.sample
            ? 'Sample document and sample findings.'
            : 'Your PDF is shown locally. These are sample findings, not an analysis of your PDF.'}{' '}
          Session, analysis, rescan and approval APIs are simulated.
        </span>
      </div>
      <ErrorMessage message={state.error} />
      <div className="review-grid" aria-busy={state.busy}>
        <Card className="panel" style={{ margin: 0, padding: 0 }}>
          <div className="panel-heading">
            <h2>Findings</h2>
            <span className="count">{state.findings.length} detected</span>
          </div>
          <div className="findings-tools">
            <div className="search">
              <Search aria-hidden="true" />
              <TextInput
                type="search"
                placeholder="Search findings…"
                aria-label="Search findings"
                value={state.query}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </div>
            <div className="filter-tabs" aria-label="Filter findings">
              <Button
                variant="secondary"
                className="filter-button"
                data-filter="all"
                aria-pressed={state.filter === 'all'}
                onClick={() => onFilterChange('all')}
              >
                All findings
              </Button>
              <Button
                variant="secondary"
                className="filter-button"
                data-filter="unselected"
                aria-pressed={state.filter === 'unselected'}
                onClick={() => onFilterChange('unselected')}
              >
                Unselected · {unselected}
              </Button>
            </div>
          </div>
          <div className="findings-list" id="findings-list" aria-label="Document findings">
            {filteredFindings.length ? (
              filteredFindings.map((finding) => (
                <button
                  type="button"
                  className="finding"
                  key={finding.id}
                  aria-pressed={finding.id === state.selected}
                  onClick={() => onSelectFinding(finding.id)}
                >
                  <span className="finding-top">
                    <span className="finding-category">
                      <span className="category-dot" />
                      {finding.type}
                    </span>
                    <span>p. 1</span>
                  </span>
                  <strong>{finding.value}</strong>
                  <span className="finding-bottom">
                    <span>{finding.category}</span>
                    <span>{finding.status[0].toUpperCase() + finding.status.slice(1)}</span>
                  </span>
                </button>
              ))
            ) : (
              <div className="empty-state">
                <Check aria-hidden="true" />
                <strong>
                  {state.findings.length
                    ? 'All clear in this view.'
                    : 'No sample findings returned.'}
                </strong>
                {state.findings.length
                  ? 'Try another search or switch to all findings.'
                  : 'You can rescan or continue to approval.'}
              </div>
            )}
          </div>
          <div className="findings-actions">
            <Button
              variant="secondary"
              className="btn"
              onClick={onRescan}
              disabled={state.busy || hasUnsaved}
            >
              {state.busy ? (
                <>
                  <Spinner /> Rescanning…
                </>
              ) : (
                <>
                  <RefreshCw aria-hidden="true" /> Rescan document
                </>
              )}
            </Button>
            <Button className="btn" onClick={onProceed} disabled={state.busy || hasUnsaved}>
              Proceed to approval <ArrowRight aria-hidden="true" />
            </Button>
            <p id="review-progress">
              {hasUnsaved
                ? 'Save your edits before continuing.'
                : `${selected} selected · ${excluded} excluded · ${unselected} unselected`}
            </p>
          </div>
        </Card>
        <Card
          className="panel viewer"
          aria-label="PDF document viewer"
          style={{ margin: 0, padding: 0 }}
        >
          <div className="viewer-toolbar">
            <div className="viewer-file">
              <FileText aria-hidden="true" />
              <span title={state.file?.name}>{state.file?.name}</span>
            </div>
            <div className="viewer-controls">
              <Button
                variant="secondary"
                size="icon"
                className="icon-btn"
                onClick={() => onZoom(-1)}
                aria-label="Zoom out"
                disabled={!state.sample || state.nativeViewer || state.zoom <= 75}
              >
                <Minus aria-hidden="true" />
              </Button>
              <span className="zoom-level">
                {!state.sample || state.nativeViewer ? 'PDF' : `${state.zoom}%`}
              </span>
              <Button
                variant="secondary"
                size="icon"
                className="icon-btn"
                onClick={() => onZoom(1)}
                aria-label="Zoom in"
                disabled={!state.sample || state.nativeViewer || state.zoom >= 150}
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="document-scroll" id="document-scroll">
            {!state.sample || state.nativeViewer ? (
              <iframe
                className="pdf-frame"
                title={`PDF preview: ${state.file?.name}`}
                src={`${state.fileUrl}#page=1&view=FitH`}
              />
            ) : (
              <SamplePaper state={state} onFindingSelect={onSelectFinding} />
            )}
          </div>
          <div className="viewer-footer">
            <span>
              {state.sample && !state.nativeViewer
                ? 'Interactive preview reflects selected findings · source PDF unchanged'
                : `${state.sample ? 'Page 1 of 1' : 'Original document'} · unchanged`}
            </span>
            {state.sample ? (
              <Button
                variant="secondary"
                className="btn btn-text"
                data-action="toggle-viewer"
                onClick={onToggleViewer}
              >
                {state.nativeViewer ? 'Interactive highlights' : 'View actual PDF'}{' '}
                <ArrowRight aria-hidden="true" />
              </Button>
            ) : (
              <Link href={state.fileUrl ?? '#'} target="_blank" rel="noopener">
                Open PDF in a new tab
              </Link>
            )}
          </div>
        </Card>
        <Card
          className="panel editor"
          aria-label="Finding editor"
          style={{ margin: 0, padding: 0 }}
        >
          <FindingEditor
            state={state}
            finding={selectedFinding}
            fieldError={fieldError}
            onDraftChange={onDraftChange}
            replacementRef={replacementRef}
            onToggleSelection={onToggleSelection}
            onExclude={onExclude}
          />
        </Card>
      </div>
      <Button
        variant="secondary"
        className="btn btn-text back-upload"
        onClick={onBack}
        disabled={state.busy || hasUnsaved}
      >
        <ArrowLeft aria-hidden="true" />
        Back to upload
      </Button>
    </Container>
  );
}

function ApprovalStep({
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

function SuccessStep({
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

function SanitiserWorkflow() {
  const [state, setState] = useState(initialState);
  const [failNext, setFailNext] = useState(false);
  const [emptyNext, setEmptyNext] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [fieldError, setFieldError] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replacementRef = useRef<HTMLTextAreaElement>(null);
  const mountedRef = useRef(false);
  const validationIdRef = useRef(0);
  const timersRef = useRef(new Map<number, () => void>());
  const failNextRef = useRef(false);
  const emptyNextRef = useRef(false);
  const { info: showToast } = useToast();

  const updateState = useCallback((updates: Partial<WorkflowState>) => {
    setState((current) => ({ ...current, ...updates }));
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const preventDrop = (event: Event) => event.preventDefault();
    const timers = timersRef.current;
    window.addEventListener('dragover', preventDrop);
    window.addEventListener('drop', preventDrop);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('dragover', preventDrop);
      window.removeEventListener('drop', preventDrop);
      for (const [timer, callback] of timers) {
        window.clearTimeout(timer);
        callback();
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const fileUrl = state.fileUrl;
    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [state.fileUrl]);

  const schedule = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timersRef.current.delete(timer);
      callback();
    }, delay);
    timersRef.current.set(timer, callback);
    return timer;
  }, []);

  const simulateRequest = useCallback(
    async <T,>(factory: () => T, delay = 850): Promise<T> => {
      const shouldFail = failNextRef.current;
      failNextRef.current = false;
      setFailNext(false);
      await new Promise<void>((resolve) => schedule(resolve, delay));
      if (!mountedRef.current) throw new Error('The demo session has ended.');
      if (shouldFail) throw new Error(simulatedRequestError);
      return factory();
    },
    [schedule],
  );

  const hasUnsaved = useMemo(
    () => state.findings.some((finding) => finding.draft !== finding.replacement),
    [state.findings],
  );

  function announce(message: string) {
    setAnnouncement(message);
  }

  function focusMain() {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function setFile(file: File, sample = false) {
    const fileUrl = URL.createObjectURL(file);
    validationIdRef.current += 1;
    setFieldError('');
    updateState({
      file,
      fileUrl,
      fileId: null,
      sample,
      findings: [],
      selected: null,
      nativeViewer: false,
      confirmed: false,
      zoom: 100,
      filter: 'all',
      query: '',
      error: '',
    });
  }

  function clearFile() {
    validationIdRef.current += 1;
    setFieldError('');
    updateState({
      file: null,
      fileUrl: null,
      fileId: null,
      sample: false,
      findings: [],
      selected: null,
      nativeViewer: false,
      confirmed: false,
    });
  }

  async function acceptFile(file: File | undefined) {
    if (!file || state.busy) return;
    const requestId = ++validationIdRef.current;
    updateState({ error: '' });
    if (!/\.pdf$/i.test(file.name)) {
      const error = 'Please choose a PDF document (.pdf).';
      updateState({ error });
      announce(error);
      return;
    }
    if (file.size > maximumPdfSize) {
      const error = 'This PDF is larger than 20 MB. Please choose a smaller document.';
      updateState({ error });
      announce(error);
      return;
    }

    let error = '';
    try {
      const header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
      if (
        !mountedRef.current ||
        requestId !== validationIdRef.current ||
        state.busy ||
        state.step !== 1
      ) {
        return;
      }
      if (header !== '%PDF-') {
        error = 'This file does not appear to be a PDF. Please choose a valid PDF document.';
        updateState({ error });
      } else {
        setFile(file);
      }
    } catch {
      if (mountedRef.current) {
        error = 'This file could not be read. Please choose the PDF again.';
        updateState({ error });
      }
    }
    if (!mountedRef.current) return;
    announce(error || `${file.name} is ready to analyse.`);
  }

  async function createSession(withSample: boolean) {
    if (state.busy) return;
    updateState({ busy: true, error: '' });
    announce('Creating a simulated session.');
    try {
      const result = await simulateRequest(() => ({
        sessionId: `demo-${state.mode === 'redaction' ? 'red' : 'anon'}-${crypto.randomUUID().slice(0, 8)}`,
      }));
      if (!mountedRef.current) return;
      const sample = withSample ? createSamplePdf() : null;
      const fileUrl = sample ? URL.createObjectURL(sample) : null;
      updateState({
        sessionId: result.sessionId,
        step: 1,
        file: sample,
        fileUrl,
        sample: Boolean(sample),
        fileId: null,
        error: '',
      });
      announce('Demo session created. Upload a PDF to continue.');
    } catch (error) {
      if (mountedRef.current) {
        updateState({ error: error instanceof Error ? error.message : String(error) });
      }
    } finally {
      if (mountedRef.current) {
        updateState({ busy: false });
        focusMain();
      }
    }
  }

  function mergeFindings(incoming: SampleFinding[]) {
    const previous = new Map(state.findings.map((finding) => [finding.id, finding]));
    const findings = incoming.map((finding): Finding => {
      const existing = previous.get(finding.id);
      if (existing) return existing;
      const replacement =
        state.mode === 'redaction' ? finding.redactionValue : finding.anonymisationValue;
      return { ...finding, replacement, draft: replacement, status: 'unselected' };
    });
    const selected = findings.some((finding) => finding.id === state.selected)
      ? state.selected
      : (findings[0]?.id ?? null);
    updateState({ findings, selected });
  }

  async function analyse(rescan = false) {
    if (state.busy || !state.sessionId || !state.file || hasUnsaved) return;
    updateState({ busy: true, error: '' });
    announce(rescan ? 'Rescanning the sample findings.' : 'Simulating document upload.');
    try {
      let fileId = state.fileId;
      if (!fileId) {
        const result = await simulateRequest(() => {
          if (!state.sessionId || !state.file) {
            throw new Error('Choose a mode and a PDF before continuing.');
          }
          return { fileId: `file-${crypto.randomUUID().slice(0, 8)}` };
        });
        if (!mountedRef.current) return;
        fileId = result.fileId;
        updateState({ fileId });
      }
      announce('Simulating document analysis.');
      const result = await simulateRequest(() => {
        const empty = emptyNextRef.current;
        emptyNextRef.current = false;
        setEmptyNext(false);
        return {
          findings: empty
            ? []
            : sampleFindings.map((finding) => ({
                ...finding,
                replacement:
                  state.mode === 'redaction' ? finding.redactionValue : finding.anonymisationValue,
              })),
        };
      }, 1600);
      if (!mountedRef.current) return;
      mergeFindings(result.findings);
      updateState({ step: 2, confirmed: false });
      announce(`${result.findings.length} sample findings returned. Review findings is ready.`);
      if (rescan)
        showToast('Demo rescan complete. Saved edits were retained for matching findings.');
    } catch (error) {
      if (mountedRef.current) {
        updateState({ error: error instanceof Error ? error.message : String(error) });
      }
    } finally {
      if (mountedRef.current) {
        updateState({ busy: false });
        focusMain();
      }
    }
  }

  function saveFindingValue() {
    const finding = state.findings.find((item) => item.id === state.selected);
    if (!finding) return null;
    const replacement = finding.draft.trim();
    if (!replacement) {
      setFieldError('Enter a value before saving this finding.');
      replacementRef.current?.focus();
      return null;
    }
    setFieldError('');
    const valueKey = state.mode === 'redaction' ? 'redactionValue' : 'anonymisationValue';
    return { ...finding, replacement, draft: replacement, [valueKey]: replacement };
  }

  function toggleSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.busy) return;
    const savedFinding = saveFindingValue();
    if (!savedFinding) return;
    const nextStatus: FindingStatus =
      savedFinding.status === 'selected' ? 'unselected' : 'selected';
    setState((current) => ({
      ...current,
      findings: current.findings.map((item) =>
        item.id === savedFinding.id ? { ...savedFinding, status: nextStatus } : item,
      ),
      confirmed: false,
    }));
    schedule(
      () => document.querySelector<HTMLButtonElement>('.editor-status-actions button')?.focus(),
      0,
    );
    showToast(
      nextStatus === 'selected'
        ? 'Finding selected. Its saved value is applied in the interactive preview.'
        : 'Finding unselected. Its original value is shown in the interactive preview.',
    );
  }

  function excludeFinding() {
    if (state.busy) return;
    const savedFinding = saveFindingValue();
    if (!savedFinding) return;
    const nextStatus: FindingStatus =
      savedFinding.status === 'excluded' ? 'unselected' : 'excluded';
    setState((current) => ({
      ...current,
      findings: current.findings.map((item) =>
        item.id === savedFinding.id ? { ...savedFinding, status: nextStatus } : item,
      ),
      confirmed: false,
    }));
    schedule(
      () => document.querySelector<HTMLButtonElement>('[data-action="exclude-finding"]')?.focus(),
      0,
    );
    showToast(
      nextStatus === 'excluded'
        ? 'Finding excluded. Its original value will be kept.'
        : 'Finding unselected. Its original value is shown in the interactive preview.',
    );
  }

  function selectFinding(id: string) {
    if (state.busy) return;
    const documentScroll = document.querySelector<HTMLElement>('#document-scroll');
    const findingsList = document.querySelector<HTMLElement>('#findings-list');
    const documentTop = documentScroll?.scrollTop ?? 0;
    const findingsTop = findingsList?.scrollTop ?? 0;
    updateState({ selected: id });
    requestAnimationFrame(() => {
      const scroll = document.querySelector<HTMLElement>('#document-scroll');
      const list = document.querySelector<HTMLElement>('#findings-list');
      if (scroll) scroll.scrollTop = documentTop;
      if (list) list.scrollTop = findingsTop;
      replacementRef.current?.focus({ preventScroll: window.innerWidth > 700 });
    });
  }

  function updateDraft(value: string) {
    setFieldError('');
    updateState({
      findings: state.findings.map((finding) =>
        finding.id === state.selected ? { ...finding, draft: value } : finding,
      ),
    });
  }

  function removeFile() {
    clearFile();
    updateState({ error: '' });
    schedule(() => document.querySelector<HTMLButtonElement>('.dropzone button')?.focus(), 0);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (state.busy) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 1) {
      updateState({ error: 'Please choose one PDF at a time.' });
    } else {
      void acceptFile(files[0]);
    }
  }

  function backToMode() {
    clearFile();
    updateState({ step: 0, sessionId: null, error: '' });
    focusMain();
  }

  function backToUpload() {
    if (hasUnsaved) return;
    updateState({ step: 1, error: '' });
    focusMain();
  }

  function backToReview() {
    updateState({ step: 2, confirmed: false, error: '' });
    focusMain();
  }

  function proceedToApproval() {
    if (hasUnsaved) return;
    updateState({ step: 3, confirmed: false, error: '' });
    focusMain();
  }

  function zoom(direction: -1 | 1) {
    updateState({ zoom: Math.max(75, Math.min(150, state.zoom + direction * 25)) });
  }

  function toggleViewer() {
    updateState({ nativeViewer: !state.nativeViewer });
    schedule(
      () => document.querySelector<HTMLButtonElement>('[data-action="toggle-viewer"]')?.focus(),
      0,
    );
  }

  async function approve() {
    if (state.busy || !state.confirmed) return;
    updateState({ busy: true, error: '' });
    try {
      const result = await simulateRequest(() => ({
        receiptId: `demo-approved-${crypto.randomUUID().slice(0, 8)}`,
      }));
      if (!mountedRef.current) return;
      updateState({ receiptId: result.receiptId, approved: true });
      announce(
        state.sample
          ? 'Demo plan approved. You can download the updated sample PDF.'
          : 'Demo plan approved. The uploaded PDF remains unchanged.',
      );
    } catch (error) {
      if (mountedRef.current) {
        updateState({ error: error instanceof Error ? error.message : String(error) });
      }
    } finally {
      if (mountedRef.current) {
        updateState({ busy: false });
        focusMain();
      }
    }
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    schedule(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadUpdatedPdf() {
    if (!state.sample || !state.file) return;
    try {
      const reviewed = new Map(state.findings.map((finding) => [finding.id, finding]));
      const outputFindings = sampleFindings.map((original) => {
        const finding = reviewed.get(original.id);
        return {
          ...original,
          value: finding?.status === 'selected' ? finding.replacement : original.value,
        };
      });
      const file = createSamplePdf(outputFindings);
      downloadBlob(file, `${state.file.name.replace(/\.pdf$/i, '')}.updated.pdf`);
      showToast('Updated sample PDF downloaded. The source PDF is unchanged.');
    } catch (error) {
      updateState({ error: error instanceof Error ? error.message : String(error) });
      schedule(
        () => document.querySelector<HTMLButtonElement>('.success-actions button')?.focus(),
        0,
      );
    }
  }

  function downloadPlan() {
    if (!state.file) return;
    const plan = {
      prototype: true,
      warning:
        'Simulated findings and review decisions. The source PDF has not been sanitised or changed.',
      sessionId: state.sessionId,
      receiptId: state.receiptId,
      mode: state.mode,
      document: state.file.name,
      findingsSource: 'local fixture, not extracted from the document',
      exportScope: 'all-findings',
      findings: state.findings.map(
        ({ id, type, value, replacement, anonymisationValue, redactionValue, status, line }) => ({
          id,
          type,
          original: value,
          replacement,
          anonymisationValue: status !== 'unselected' ? anonymisationValue : null,
          redactionValue: status !== 'unselected' ? redactionValue : null,
          included: status === 'selected',
          reviewed: status !== 'unselected',
          status,
          sampleLocation: { page: 1, description: line },
        }),
      ),
    };
    downloadBlob(
      new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
      `${state.file.name.replace(/\.pdf$/i, '')}.review-plan.json`,
    );
    showToast('Demo review plan downloaded. The PDF is unchanged.');
  }

  function restart() {
    clearFile();
    setState({ ...initialState, mode: state.mode });
    setFieldError('');
    focusMain();
  }

  const content = state.approved ? (
    <SuccessStep
      state={state}
      onDownloadPdf={downloadUpdatedPdf}
      onDownloadPlan={downloadPlan}
      onReview={backToReview}
      onRestart={restart}
    />
  ) : state.step === 0 ? (
    <ModeStep
      state={state}
      onModeChange={(mode) => updateState({ mode })}
      onCreate={(withSample) => void createSession(withSample)}
    />
  ) : state.step === 1 ? (
    <UploadStep
      state={state}
      dragging={dragging}
      onFile={(file) => {
        if (file) void acceptFile(file);
      }}
      onDrop={onDrop}
      onDragOver={(event) => {
        event.preventDefault();
        if (!state.busy) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onRemove={removeFile}
      onBrowse={() => inputRef.current?.click()}
      onLoadSample={() => {
        setFile(createSamplePdf(), true);
        schedule(
          () => document.querySelector<HTMLButtonElement>('[data-action="analyse"]')?.focus(),
          0,
        );
      }}
      onBack={backToMode}
      onAnalyse={() => void analyse()}
      inputRef={inputRef}
    />
  ) : state.step === 2 ? (
    <ReviewStep
      state={state}
      hasUnsaved={hasUnsaved}
      fieldError={fieldError}
      replacementRef={replacementRef}
      onSearchChange={(query) => updateState({ query })}
      onFilterChange={(filter) => {
        updateState({ filter });
        schedule(
          () => document.querySelector<HTMLButtonElement>(`[data-filter="${filter}"]`)?.focus(),
          0,
        );
      }}
      onSelectFinding={selectFinding}
      onDraftChange={updateDraft}
      onToggleSelection={toggleSelection}
      onExclude={excludeFinding}
      onBack={backToUpload}
      onRescan={() => void analyse(true)}
      onProceed={proceedToApproval}
      onZoom={zoom}
      onToggleViewer={toggleViewer}
    />
  ) : (
    <ApprovalStep
      state={state}
      onBack={backToReview}
      onConfirmationChange={(confirmed) => updateState({ confirmed })}
      onApprove={() => void approve()}
    />
  );

  return (
    <div className="app-shell">
      <WorkflowHeader />
      <nav className="workflow" aria-label="Sanitisation progress">
        <ol>
          {steps.map((label, index) => (
            <li
              key={label}
              className={index === state.step ? 'active' : index < state.step ? 'complete' : ''}
              aria-current={index === state.step ? 'step' : undefined}
            >
              <span className="step-number">
                {index < state.step ? <Check aria-hidden="true" /> : `0${index + 1}`}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ol>
      </nav>
      <main id="main" ref={mainRef} tabIndex={-1}>
        {content}
      </main>
      <WorkflowFooter
        failNext={failNext}
        emptyNext={emptyNext}
        onFailNextChange={(value) => {
          failNextRef.current = value;
          setFailNext(value);
        }}
        onEmptyNextChange={(value) => {
          emptyNextRef.current = value;
          setEmptyNext(value);
        }}
      />
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}

export default function SanitiserWorkflowPage() {
  return (
    <ToastProvider>
      <SanitiserWorkflow />
    </ToastProvider>
  );
}
