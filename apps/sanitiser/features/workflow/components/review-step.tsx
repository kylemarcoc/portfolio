import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Info,
  Minus,
  PenLine,
  Plus,
  RefreshCw,
  Repeat2,
  Search,
} from 'lucide-react';
import { Button, Card, Container, Link, TextInput } from '@portfolio/ui';
import type { FormEvent, RefObject } from 'react';
import { ErrorMessage, Eyebrow, Spinner } from './workflow-chrome';
import { FindingEditor, SamplePaper } from './review-document';
import type { WorkflowState } from '../types';

export function ReviewStep({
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
            <div className="filter-tabs" role="group" aria-label="Filter findings">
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
          <div
            className="findings-list"
            id="findings-list"
            role="group"
            aria-label="Document findings"
          >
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
          role="region"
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
          role="region"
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
