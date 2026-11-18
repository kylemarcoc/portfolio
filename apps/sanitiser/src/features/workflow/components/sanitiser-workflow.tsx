'use client';

import { createSamplePdf } from '../../../lib/utils';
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
          state={state}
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
            state={state}
            onModeChange={(mode) => updateState({ mode })}
            onCreate={(withSample) => void createSession(withSample)}
          />
        );
      case 1:
        return (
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
        );
      case 2:
        return (
          <ReviewStep
            state={state}
            storageBaseUrl={storageBaseUrl}
            hasUnsaved={hasUnsaved}
            fieldError={fieldError}
            replacementRef={replacementRef}
            onSearchChange={(query) => updateState({ query })}
            onFilterChange={(filter) => {
              updateState({ filter });
              schedule(
                () =>
                  document.querySelector<HTMLButtonElement>(`[data-filter="${filter}"]`)?.focus(),
                0,
              );
            }}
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
            state={state}
            onBack={backToReview}
            onConfirmationChange={(confirmed) => updateState({ confirmed })}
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
        sessionAvailable={Boolean(state.sessionId && state.sessionToken)}
        busy={state.busy}
        onDeleteSession={restart}
      />
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}

export default function SanitiserWorkflowPage({
  storageBaseUrl,
}: {
  storageBaseUrl: string | null;
}) {
  return (
    <ToastProvider>
      <SanitiserWorkflow storageBaseUrl={storageBaseUrl} />
    </ToastProvider>
  );
}
