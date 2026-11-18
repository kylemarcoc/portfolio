'use client';

import { Stepper, ToastProvider } from '@portfolio/ui';
import { ApprovalStep } from './approval-step';
import { ModeStep } from './mode-step';
import { ReviewStep } from './review-step';
import { SuccessStep } from './success-step';
import { UploadStep } from './upload-step';
import { WorkflowFooter, WorkflowHeader } from './workflow-chrome';
import { useSanitiserWorkflow } from '../hooks/use-sanitiser-workflow';
import { steps } from '../types';

function SanitiserWorkflow({ storageBaseUrl }: { storageBaseUrl: string | null }) {
  const {
    state,
    sessionAvailable,
    dragging,
    setDragging,
    announcement,
    fieldError,
    hasUnsaved,
    loadPagePreview,
    mainRef,
    inputRef,
    browseButtonRef,
    analyseButtonRef,
    replacementRef,
    selectButtonRef,
    excludeButtonRef,
    documentScrollRef,
    findingsListRef,
    allFilterRef,
    unselectedFilterRef,
    downloadPdfButtonRef,
    setMode,
    setSearchQuery,
    setFilter,
    setConfirmed,
    loadSample,
    acceptFile,
    createSession,
    analyse,
    onDrop,
    removeFile,
    backToMode,
    backToUpload,
    backToReview,
    proceedToApproval,
    selectFinding,
    updateDraft,
    saveDraft,
    toggleSelection,
    excludeFinding,
    approve,
    downloadUpdatedPdf,
    downloadPlan,
    restart,
  } = useSanitiserWorkflow(storageBaseUrl);

  function renderWorkflowStep() {
    if (state.approved) {
      return (
        <SuccessStep
          error={state.error}
          exportJobId={state.exportJobId}
          receiptId={state.receiptId}
          downloadPdfButtonRef={downloadPdfButtonRef}
          onDownloadPdf={downloadUpdatedPdf}
          onDownloadPlan={downloadPlan}
          onRestart={restart}
        />
      );
    }

    switch (state.step) {
      case 0:
        return (
          <ModeStep
            mode={state.mode}
            busy={state.busy}
            error={state.error}
            onModeChange={setMode}
            onCreate={(withSample) => void createSession(withSample)}
          />
        );
      case 1:
        return (
          <UploadStep
            sessionId={state.sessionId}
            mode={state.mode}
            file={state.file}
            fileId={state.fileId}
            sample={state.sample}
            busy={state.busy}
            error={state.error}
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
            onLoadSample={loadSample}
            onBack={backToMode}
            onAnalyse={() => void analyse()}
            inputRef={inputRef}
            browseButtonRef={browseButtonRef}
            analyseButtonRef={analyseButtonRef}
          />
        );
      case 2:
        return (
          <ReviewStep
            sessionId={state.sessionId}
            mode={state.mode}
            filename={state.file?.name ?? null}
            fileUrl={state.fileUrl}
            findings={state.findings}
            selectedId={state.selected}
            filter={state.filter}
            query={state.query}
            pageCount={state.pageCount}
            pageSizes={state.pageSizes}
            warnings={state.warnings}
            previewVersion={state.previewVersion}
            busy={state.busy}
            error={state.error}
            hasUnsaved={hasUnsaved}
            fieldError={fieldError}
            loadPagePreview={loadPagePreview}
            replacementRef={replacementRef}
            selectButtonRef={selectButtonRef}
            excludeButtonRef={excludeButtonRef}
            documentScrollRef={documentScrollRef}
            findingsListRef={findingsListRef}
            allFilterRef={allFilterRef}
            unselectedFilterRef={unselectedFilterRef}
            onSearchChange={setSearchQuery}
            onFilterChange={setFilter}
            onSelectFinding={selectFinding}
            onDraftChange={updateDraft}
            onSaveDraft={() => void saveDraft()}
            onToggleSelection={toggleSelection}
            onExclude={excludeFinding}
            onBack={backToUpload}
            onRescan={() => void analyse(true)}
            onProceed={proceedToApproval}
          />
        );
      default:
        return (
          <ApprovalStep
            sessionId={state.sessionId}
            mode={state.mode}
            filename={state.file?.name ?? null}
            findings={state.findings}
            confirmed={state.confirmed}
            busy={state.busy}
            error={state.error}
            onBack={backToReview}
            onConfirmationChange={setConfirmed}
            onApprove={() => void approve()}
          />
        );
    }
  }

  return (
    <div className="app-shell">
      <WorkflowHeader />
      <Stepper
        steps={steps}
        currentStep={state.approved ? steps.length : state.step}
        aria-label="Sanitisation progress"
        className="workflow"
      />
      <main id="main" ref={mainRef} tabIndex={-1}>
        {renderWorkflowStep()}
      </main>
      <WorkflowFooter
        sessionAvailable={sessionAvailable}
        busy={state.busy}
        onDeleteSession={restart}
      />
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}

export function SanitiserWorkflowPage({ storageBaseUrl }: { storageBaseUrl: string | null }) {
  return (
    <ToastProvider>
      <SanitiserWorkflow storageBaseUrl={storageBaseUrl} />
    </ToastProvider>
  );
}

export default SanitiserWorkflowPage;
