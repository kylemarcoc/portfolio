import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Info,
  PenLine,
  RefreshCw,
  Repeat2,
  Search,
} from 'lucide-react';
import { Button, Card, Container, Link, TextInput } from '@portfolio/ui';
import type { FormEvent, RefObject } from 'react';
import { ErrorMessage, Eyebrow, Spinner } from './workflow-chrome';
import { FindingEditor } from './review-document';
import type { WorkflowState } from '../types';
import { fetchPagePreview } from '../client';

export function ReviewStep({
  state,
  hasUnsaved,
  fieldError,
  replacementRef,
  onSearchChange,
  onFilterChange,
  onSelectFinding,
  onDraftChange,
  onSaveDraft,
  onToggleSelection,
  onExclude,
  onBack,
  onRescan,
  onProceed,
}: {
  state: WorkflowState;
  hasUnsaved: boolean;
  fieldError: string;
  replacementRef: RefObject<HTMLTextAreaElement | null>;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: 'all' | 'unselected') => void;
  onSelectFinding: (id: string) => void;
  onDraftChange: (value: string) => void;
  onSaveDraft: () => void;
  onToggleSelection: (event: FormEvent<HTMLFormElement>) => void;
  onExclude: () => void;
  onBack: () => void;
  onRescan: () => void;
  onProceed: () => void;
}) {
  const selected = state.findings.filter((finding) => finding.status === 'selected').length;
  const excluded = state.findings.filter((finding) => finding.status === 'excluded').length;
  const unselected = state.findings.filter((finding) => finding.status === 'unselected').length;
  const unsavedFindings = state.findings.filter((finding) => finding.draft !== finding.replacement);
  const filteredFindings = state.findings.filter(
    (finding) =>
      (state.filter !== 'unselected' || finding.status === 'unselected') &&
      `${finding.value} ${finding.type}`.toLowerCase().includes(state.query.toLowerCase()),
  );
  const selectedFinding = state.findings.find((finding) => finding.id === state.selected);
  const [previewPage, setPreviewPage] = useState(selectedFinding?.page ?? 1);
  const effectivePage = Math.min(Math.max(1, previewPage), Math.max(1, state.pageCount));
  const [preview, setPreview] = useState<{
    page: number;
    version: number;
    url: string | null;
    error: string;
    loading: boolean;
  }>({ page: 0, version: -1, url: null, error: '', loading: true });
  const hasSession = Boolean(state.sessionId && state.sessionToken);

  useEffect(() => {
    if (!state.sessionId || !state.sessionToken) return;

    let active = true;
    let objectUrl: string | null = null;

    void fetchPagePreview(state.sessionId, state.sessionToken, effectivePage)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPreview({
          page: effectivePage,
          version: state.previewVersion,
          url: objectUrl,
          error: '',
          loading: false,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setPreview({
          page: effectivePage,
          version: state.previewVersion,
          url: null,
          error: error instanceof Error ? error.message : 'This page preview could not be loaded.',
          loading: false,
        });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [state.sessionId, state.sessionToken, effectivePage, state.previewVersion]);

  const previewMatchesPage =
    preview.page === effectivePage && preview.version === state.previewVersion;
  const previewUrl = previewMatchesPage ? preview.url : null;
  const previewError = hasSession
    ? previewMatchesPage
      ? preview.error
      : ''
    : 'This session has expired. Start a new session to continue.';
  const previewLoading = hasSession && (!previewMatchesPage || preview.loading);
  const previewSize = state.pageSizes[effectivePage - 1] ?? { width: 612, height: 792 };
  const pageFindings = state.findings.filter((finding) => finding.page === effectivePage);
  const selectFinding = (id: string) => {
    const finding = state.findings.find((item) => item.id === id);
    if (finding) setPreviewPage(finding.page);
    onSelectFinding(id);
  };

  return (
    <Container size="full" className="workspace" style={{ marginBlock: 0 }}>
      <div className="workspace-heading">
        <div>
          <Eyebrow>A SECOND LOOK, BEFORE YOU SHARE</Eyebrow>
          <h1>Review findings</h1>
          <p>
            {state.findings.length} text matches across {state.pageCount} pages. Review every page
            before continuing.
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
          Automatic text matching can miss sensitive details. Confirm each match and review the full
          document, including every page flagged below. Scanned pages need OCR and are not analysed.
        </span>
      </div>
      {state.warnings.length > 0 && (
        <div className="callout" role="status">
          <Info aria-hidden="true" />
          <span>{state.warnings.join(' ')}</span>
        </div>
      )}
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
                  onClick={() => selectFinding(finding.id)}
                >
                  <span className="finding-top">
                    <span className="finding-category">
                      <span className="category-dot" aria-hidden="true" />
                      {finding.type}
                    </span>
                    <span>p. {finding.page}</span>
                  </span>
                  <strong>{finding.value}</strong>
                  <span className="finding-bottom">
                    <span>{finding.category}</span>
                    <span>
                      {finding.draft !== finding.replacement ? 'Unsaved · ' : ''}
                      {finding.status[0].toUpperCase() + finding.status.slice(1)}
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <div className="empty-state">
                <Check aria-hidden="true" />
                <strong>
                  {state.findings.length
                    ? 'No findings match this view.'
                    : 'No text matches returned.'}
                </strong>
                {state.findings.length
                  ? 'Try another search or switch to all findings.'
                  : 'Review every page or rescan before approval.'}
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
                ? `Unsaved edits on ${unsavedFindings.map((finding) => `${finding.type} (p. ${finding.page})`).join(', ')}. Save before continuing.`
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
              <span className="zoom-level">Original PDF</span>
            </div>
          </div>
          <div className="document-scroll" id="document-scroll">
            {previewUrl ? (
              <div className="pdf-page-preview">
                <img
                  className="pdf-page-image"
                  src={previewUrl}
                  alt={`PDF page ${effectivePage} of ${state.pageCount}`}
                  draggable={false}
                  style={{ aspectRatio: `${previewSize.width} / ${previewSize.height}` }}
                />
                {pageFindings.map((finding) => {
                  const left = Math.max(
                    0,
                    Math.min(100, (finding.rect.x / previewSize.width) * 100),
                  );
                  const top = Math.max(
                    0,
                    Math.min(100, (finding.rect.y / previewSize.height) * 100),
                  );
                  return (
                    <button
                      key={finding.id}
                      type="button"
                      className={`pdf-match-overlay${finding.id === state.selected ? ' selected' : ''}${finding.status === 'excluded' ? ' excluded' : ''}`}
                      style={{
                        left: `${left}%`,
                        top: `${top}%`,
                        width: `${Math.min(100 - left, (finding.rect.width / previewSize.width) * 100)}%`,
                        height: `${Math.min(100 - top, (finding.rect.height / previewSize.height) * 100)}%`,
                      }}
                      aria-label={`Review ${finding.type}, page ${finding.page}, ${finding.status}: ${finding.value}`}
                      aria-pressed={finding.id === state.selected}
                      onClick={() => selectFinding(finding.id)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="empty-state" role={previewError ? 'alert' : 'status'}>
                {previewError ||
                  (previewLoading ? 'Loading page preview...' : 'Page preview is unavailable.')}
              </div>
            )}
          </div>
          <div className="viewer-footer">
            <div className="pdf-page-controls" role="group" aria-label="PDF page navigation">
              <Button
                variant="secondary"
                size="icon"
                className="icon-btn"
                aria-label="Previous PDF page"
                disabled={effectivePage <= 1 || state.busy}
                onClick={() => setPreviewPage((page) => Math.max(1, page - 1))}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span aria-live="polite">
                Page {effectivePage} of {state.pageCount}
              </span>
              <Button
                variant="secondary"
                size="icon"
                className="icon-btn"
                aria-label="Next PDF page"
                disabled={effectivePage >= state.pageCount || state.busy}
                onClick={() => setPreviewPage((page) => Math.min(state.pageCount, page + 1))}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
            <span>Original document, unchanged</span>
            {state.fileUrl && (
              <Link href={state.fileUrl} target="_blank" rel="noopener noreferrer">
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
            onSaveDraft={onSaveDraft}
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
