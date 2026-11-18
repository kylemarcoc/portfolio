import { useEffect, useMemo, useState, type FormEvent, type RefObject } from 'react';
import { ArrowLeft, Info, PenLine, Repeat2 } from 'lucide-react';
import { Button, Card, Container } from '@portfolio/ui';
import { ErrorMessage, Eyebrow } from './workflow-chrome';
import { FindingEditor } from './review-document';
import { ReviewFindingsPanel } from './review-findings-panel';
import { ReviewDocumentViewer } from './review-viewer';
import type { Finding, WorkflowState } from '../types';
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
  const summary = useMemo(() => {
    let selected = 0;
    let excluded = 0;
    let unselected = 0;
    const unsavedFindings: Finding[] = [];
    const filteredFindings: Finding[] = [];
    const normalizedQuery = state.query.toLowerCase();

    for (const finding of state.findings) {
      if (finding.status === 'selected') selected += 1;
      else if (finding.status === 'excluded') excluded += 1;
      else unselected += 1;

      if (finding.draft !== finding.replacement) {
        unsavedFindings.push(finding);
      }

      if (
        (state.filter !== 'unselected' || finding.status === 'unselected') &&
        `${finding.value} ${finding.type}`.toLowerCase().includes(normalizedQuery)
      ) {
        filteredFindings.push(finding);
      }
    }

    return { selected, excluded, unselected, unsavedFindings, filteredFindings };
  }, [state.findings, state.filter, state.query]);

  const selectedFinding = useMemo(
    () => state.findings.find((finding) => finding.id === state.selected),
    [state.findings, state.selected],
  );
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

    const controller = new AbortController();
    let objectUrl: string | null = null;

    void fetchPagePreview(state.sessionId, state.sessionToken, effectivePage, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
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
        if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
          return;
        }
        setPreview({
          page: effectivePage,
          version: state.previewVersion,
          url: null,
          error: error instanceof Error ? error.message : 'This page preview could not be loaded.',
          loading: false,
        });
      });

    return () => {
      controller.abort();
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
  const pageFindings = useMemo(
    () => state.findings.filter((finding) => finding.page === effectivePage),
    [state.findings, effectivePage],
  );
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
        <ReviewFindingsPanel
          state={state}
          hasUnsaved={hasUnsaved}
          summary={summary}
          onSearchChange={onSearchChange}
          onFilterChange={onFilterChange}
          onSelectFinding={selectFinding}
          onRescan={onRescan}
          onProceed={onProceed}
        />
        <ReviewDocumentViewer
          state={state}
          effectivePage={effectivePage}
          previewUrl={previewUrl}
          previewError={previewError}
          previewLoading={previewLoading}
          previewSize={previewSize}
          pageFindings={pageFindings}
          onSelectFinding={selectFinding}
          onPageChange={setPreviewPage}
        />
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
