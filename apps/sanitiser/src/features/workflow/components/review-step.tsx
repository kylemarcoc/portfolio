import { useMemo, type FormEvent, type RefObject } from 'react';
import { ArrowLeft, Info, PenLine, Repeat2 } from 'lucide-react';
import { Button, Card, Container } from '@portfolio/ui';
import { ErrorMessage, Eyebrow } from './workflow-chrome';
import { FindingEditor } from './review-document';
import { ReviewFindingsPanel } from './review-findings-panel';
import { ReviewDocumentViewer } from './review-viewer';
import { usePagePreview } from '../hooks/use-page-preview';
import type { Finding, SanitisationMode } from '../types';
import { summarizeFindings } from '../workflow-helpers';

export function ReviewStep({
  sessionId,
  mode,
  filename,
  fileUrl,
  findings,
  selectedId,
  filter,
  query,
  pageCount,
  pageSizes,
  warnings,
  previewVersion,
  busy,
  error,
  hasUnsaved,
  fieldError,
  loadPagePreview,
  replacementRef,
  selectButtonRef,
  excludeButtonRef,
  documentScrollRef,
  findingsListRef,
  allFilterRef,
  unselectedFilterRef,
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
  sessionId: string | null;
  mode: SanitisationMode;
  filename: string | null;
  fileUrl: string | null;
  findings: readonly Finding[];
  selectedId: string | null;
  filter: 'all' | 'unselected';
  query: string;
  pageCount: number;
  pageSizes: ReadonlyArray<{ width: number; height: number }>;
  warnings: readonly string[];
  previewVersion: number;
  busy: boolean;
  error: string;
  hasUnsaved: boolean;
  fieldError: string;
  loadPagePreview: ((page: number, signal: AbortSignal) => Promise<Blob>) | null;
  replacementRef: RefObject<HTMLTextAreaElement | null>;
  selectButtonRef: RefObject<HTMLButtonElement | null>;
  excludeButtonRef: RefObject<HTMLButtonElement | null>;
  documentScrollRef: RefObject<HTMLDivElement | null>;
  findingsListRef: RefObject<HTMLDivElement | null>;
  allFilterRef: RefObject<HTMLButtonElement | null>;
  unselectedFilterRef: RefObject<HTMLButtonElement | null>;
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
  const summary = useMemo(
    () => summarizeFindings(findings, filter, query),
    [findings, filter, query],
  );

  const selectedIndex = useMemo(
    () => findings.findIndex((finding) => finding.id === selectedId),
    [findings, selectedId],
  );
  const selectedFinding = selectedIndex >= 0 ? findings[selectedIndex] : undefined;

  const { effectivePage, setPreviewPage, previewUrl, previewError, previewLoading } =
    usePagePreview({
      initialPage: selectedFinding?.page ?? 1,
      pageCount,
      previewVersion,
      loadPagePreview,
    });

  const previewSize = pageSizes[effectivePage - 1] ?? { width: 612, height: 792 };
  const pageFindings = useMemo(
    () => findings.filter((finding) => finding.page === effectivePage),
    [findings, effectivePage],
  );
  const selectFinding = (id: string) => {
    const finding = findings.find((item) => item.id === id);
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
            {findings.length} text matches across {pageCount} pages. Review every page before
            continuing.
          </p>
        </div>
        <div className="workspace-meta">
          <code>{sessionId}</code>
          <span className="pill green">
            {mode === 'redaction' ? <PenLine aria-hidden="true" /> : <Repeat2 aria-hidden="true" />}
            {mode === 'redaction' ? 'Redaction' : 'Anonymisation'}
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
      {warnings.length > 0 && (
        <div className="callout" role="status">
          <Info aria-hidden="true" />
          <span>{warnings.join(' ')}</span>
        </div>
      )}
      <ErrorMessage message={error} />
      <div className="review-grid" aria-busy={busy}>
        <ReviewFindingsPanel
          totalCount={findings.length}
          selectedId={selectedId}
          filter={filter}
          query={query}
          busy={busy}
          hasUnsaved={hasUnsaved}
          summary={summary}
          findingsListRef={findingsListRef}
          allFilterRef={allFilterRef}
          unselectedFilterRef={unselectedFilterRef}
          onSearchChange={onSearchChange}
          onFilterChange={onFilterChange}
          onSelectFinding={selectFinding}
          onRescan={onRescan}
          onProceed={onProceed}
        />
        <ReviewDocumentViewer
          filename={filename}
          fileUrl={fileUrl}
          pageCount={pageCount}
          selectedId={selectedId}
          busy={busy}
          effectivePage={effectivePage}
          previewUrl={previewUrl}
          previewError={previewError}
          previewLoading={previewLoading}
          previewSize={previewSize}
          pageFindings={pageFindings}
          documentScrollRef={documentScrollRef}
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
            mode={mode}
            totalCount={findings.length}
            findingPosition={selectedIndex + 1}
            busy={busy}
            finding={selectedFinding}
            fieldError={fieldError}
            onDraftChange={onDraftChange}
            onSaveDraft={onSaveDraft}
            replacementRef={replacementRef}
            selectButtonRef={selectButtonRef}
            excludeButtonRef={excludeButtonRef}
            onToggleSelection={onToggleSelection}
            onExclude={onExclude}
          />
        </Card>
      </div>
      <Button
        variant="secondary"
        className="btn btn-text back-upload"
        onClick={onBack}
        disabled={busy || hasUnsaved}
      >
        <ArrowLeft aria-hidden="true" />
        Back to upload
      </Button>
    </Container>
  );
}
