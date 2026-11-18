import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { Button, Card, Link } from '@portfolio/ui';
import type { Finding, WorkflowState } from '../types';

/** Center PDF page preview panel with interactive finding overlays and pagination. */
export function ReviewDocumentViewer({
  state,
  effectivePage,
  previewUrl,
  previewError,
  previewLoading,
  previewSize,
  pageFindings,
  onSelectFinding,
  onPageChange,
}: {
  state: WorkflowState;
  effectivePage: number;
  previewUrl: string | null;
  previewError: string;
  previewLoading: boolean;
  previewSize: { width: number; height: number };
  pageFindings: Finding[];
  onSelectFinding: (id: string) => void;
  onPageChange: (updater: (page: number) => number) => void;
}) {
  return (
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
              const left = Math.max(0, Math.min(100, (finding.rect.x / previewSize.width) * 100));
              const top = Math.max(0, Math.min(100, (finding.rect.y / previewSize.height) * 100));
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
                  onClick={() => onSelectFinding(finding.id)}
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
            onClick={() => onPageChange((page) => Math.max(1, page - 1))}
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
            onClick={() => onPageChange((page) => Math.min(state.pageCount, page + 1))}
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
  );
}
