'use client';

import { createSamplePdf } from './samplePdf';
import { Stepper, ToastProvider } from '@portfolio/ui';
import { ApprovalStep } from './components/approval-step';
import { ModeStep } from './components/mode-step';
import { ReviewStep } from './components/review-step';
import { SuccessStep } from './components/success-step';
import { UploadStep } from './components/upload-step';
import { WorkflowFooter, WorkflowHeader } from './components/workflow-chrome';
import { useSanitiserWorkflow } from './hooks/use-sanitiser-workflow';
import { steps } from './types';

function SanitiserWorkflow() {
  const {
    state,
    failNext,
    emptyNext,
    dragging,
    setDragging,
    announcement,
    fieldError,
    mainRef,
    inputRef,
    replacementRef,
    hasUnsaved,
    updateState,
    schedule,
    setFile,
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
    toggleSelection,
    excludeFinding,
    zoom,
    toggleViewer,
    approve,
    downloadUpdatedPdf,
    downloadPlan,
    restart,
    setFailNext,
    setEmptyNext,
  } = useSanitiserWorkflow();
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
      <Stepper
        steps={steps}
        currentStep={state.step}
        aria-label="Sanitisation progress"
        className="workflow"
      />
      <main id="main" ref={mainRef} tabIndex={-1}>
        {content}
      </main>
      <WorkflowFooter
        failNext={failNext}
        emptyNext={emptyNext}
        onFailNextChange={setFailNext}
        onEmptyNextChange={setEmptyNext}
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
