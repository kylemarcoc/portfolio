import { ArrowLeft, ArrowRight, FileText, Info, Plus, Upload, X } from 'lucide-react';
import { Button, Card, Container, FileUpload } from '@portfolio/ui';
import type { ChangeEvent, DragEvent, RefObject } from 'react';
import { ErrorMessage, Eyebrow, SessionBar, Spinner } from './workflow-chrome';
import { formatPdfByteSize } from '../workflow-helpers';
import type { SanitisationMode } from '../types';

export function UploadStep({
  sessionId,
  mode,
  file,
  fileId,
  sample,
  busy,
  error,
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
  browseButtonRef,
  analyseButtonRef,
}: {
  sessionId: string | null;
  mode: SanitisationMode;
  file: File | null;
  fileId: string | null;
  sample: boolean;
  busy: boolean;
  error: string;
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
  browseButtonRef: RefObject<HTMLButtonElement | null>;
  analyseButtonRef: RefObject<HTMLButtonElement | null>;
}) {
  if (busy && fileId) {
    return (
      <section className="loading-view" aria-busy="true">
        <Spinner />
        <Eyebrow centered>GETTING THE DETAILS RIGHT</Eyebrow>
        <h1>Looking a little closer.</h1>
        <p>
          Extracting selectable text and matching supported personal details.
          <br />
          You’ll review them before anything is approved.
        </p>
        <div className="loading-track">
          <span />
        </div>
        <span className="field-hint">{file?.name} · server analysis</span>
      </section>
    );
  }

  return (
    <Container className="setup upload-shell">
      <SessionBar sessionId={sessionId} mode={mode} />
      <div className="setup-intro">
        <Eyebrow centered>A FRESH START FOR YOUR DOCUMENT</Eyebrow>
        <h1>Let’s bring your PDF in.</h1>
        <p>Upload a document, then take a closer look at the details that need your attention.</p>
      </div>
      <ErrorMessage message={error} />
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
        <Button
          ref={browseButtonRef}
          variant="secondary"
          className="btn"
          onClick={onBrowse}
          disabled={busy}
        >
          <Plus aria-hidden="true" />
          Browse files
        </Button>
        <FileUpload
          ref={inputRef}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          accept=".pdf,application/pdf"
          aria-label="Choose a PDF document"
          disabled={busy}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const selectedFile = event.target.files?.[0];
            event.target.value = '';
            onFile(selectedFile);
          }}
        />
        <div className="file-note">PDF documents only · up to 20 MB</div>
      </div>
      {file && (
        <Card className="file-card" style={{ marginBlockEnd: 0 }}>
          <span className="file-icon">
            <FileText aria-hidden="true" />
          </span>
          <div className="file-name">
            <strong>{file.name}</strong>
            <span>
              {formatPdfByteSize(file.size)} · {sample ? 'Sample document' : 'PDF preview'} · Ready
              to analyse
            </span>
          </div>
          <Button
            variant="secondary"
            size="icon"
            className="icon-btn"
            style={{ marginBlock: 0, padding: 0 }}
            onClick={onRemove}
            aria-label="Remove selected PDF"
            disabled={busy}
          >
            <X aria-hidden="true" />
          </Button>
        </Card>
      )}
      <div className="callout">
        <Info aria-hidden="true" />
        <span>
          Your PDF is uploaded to private temporary storage for text analysis. Automatic matches can
          miss sensitive details; review every page before downloading the result.
        </span>
      </div>
      <div className="setup-actions">
        <Button variant="secondary" className="btn btn-text" onClick={onBack} disabled={busy}>
          <ArrowLeft aria-hidden="true" />
          Change mode
        </Button>
        <Button
          ref={analyseButtonRef}
          className="btn"
          data-action="analyse"
          onClick={onAnalyse}
          disabled={!file || busy}
        >
          {busy ? (
            <>
              <Spinner /> Uploading PDF…
            </>
          ) : (
            <>
              Upload &amp; analyse <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
      {!file && (
        <div className="sample-file-action">
          <Button variant="secondary" className="btn btn-text" onClick={onLoadSample}>
            Use the sample PDF instead
          </Button>
        </div>
      )}
    </Container>
  );
}
