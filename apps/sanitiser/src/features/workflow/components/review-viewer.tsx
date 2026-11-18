import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { Button, Card, Link } from '@portfolio/ui';
import type { RefObject } from 'react';
import type { Finding } from '../types';

/** Center PDF page preview panel with interactive finding overlays and pagination. */
export function ReviewDocumentViewer({
  filename,
  fileUrl,
  pageCount,
  selectedId,
  busy,
  effectivePage,
  previewUrl,
  previewError,
  previewLoading,
  previewSize,
  pageFindings,
  documentScrollRef,
  onSelectFinding,
  onPageChange,
}: {
  filename: string | null;
  fileUrl: string | null;
  pageCount: number;
  selectedId: string | null;
  busy: boolean;
  effectivePage: number;
  previewUrl: string | null;
  previewError: string;
  previewLoading: boolean;
  previewSize: { width: number; height: number };
  pageFindings: readonly Finding[];
  documentScrollRef: RefObject<HTMLDivElement | null>;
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
          <span title={filename ?? undefined}>{filename}</span>
        </div>
        <div className="viewer-controls">
          <span className="zoom-level">Original PDF</span>
        </div>
      </div>
      <div ref={documentScrollRef} className="document-scroll" id="document-scroll">
        {previewUrl ? (
          <div className="pdf-page-preview">
            <img
              className="pdf-page-image"
              src={previewUrl}
              alt={`PDF page ${effectivePage} of ${pageCount}`}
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
                  className={`pdf-match-overlay${finding.id === selectedId ? ' selected' : ''}${finding.status === 'excluded' ? ' excluded' : ''}`}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${Math.min(100 - left, (finding.rect.width / previewSize.width) * 100)}%`,
                    height: `${Math.min(100 - top, (finding.rect.height / previewSize.height) * 100)}%`,
                  }}
                  aria-label={`Review ${finding.type}, page ${finding.page}, ${finding.status}: ${finding.value}`}
                  aria-pressed={finding.id === selectedId}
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
            disabled={effectivePage <= 1 || busy}
            onClick={() => onPageChange((page) => Math.max(1, page - 1))}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <span aria-live="polite">
            Page {effectivePage} of {pageCount}
          </span>
          <Button
            variant="secondary"
            size="icon"
            className="icon-btn"
            aria-label="Next PDF page"
            disabled={effectivePage >= pageCount || busy}
            onClick={() => onPageChange((page) => Math.min(pageCount, page + 1))}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <span>Original document, unchanged</span>
        {fileUrl && (
          <Link href={fileUrl} target="_blank" rel="noopener noreferrer">
            Open PDF in a new tab
          </Link>
        )}
      </div>
    </Card>
  );
}
