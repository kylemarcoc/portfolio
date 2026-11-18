'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import { useToast } from '@portfolio/ui';
import { createSamplePdf } from '../../../lib/sample-pdf';
import {
  initialState,
  type AnalysisResult,
  type FindingStatus,
  type SanitisationMode,
  type WorkflowState,
} from '../types';
import {
  SanitiserApiError,
  createServerSession,
  deleteServerDocument,
  deleteServerSession,
  downloadExport,
  fetchPagePreview,
  saveReview,
  startAnalysis,
  startApproval,
  uploadDocument,
  waitForJob,
} from '../client';
import {
  buildReviewPlanPayload,
  buildSanitisedFilename,
  getFindingStatusToastMessage,
  resolveFindingSave,
  validatePdfSelection,
} from '../workflow-helpers';
import { workflowReducer } from '../workflow-reducer';

function getErrorMessage(error: unknown, fallback?: string): string {
  if (error instanceof Error) return error.message;
  return fallback ?? String(error);
}

/** Coordinates multi-step sanitiser workflow state, actions, focus management, and polling. */
export function useSanitiserWorkflow(storageBaseUrl: string | null) {
  const [state, dispatch] = useReducer(workflowReducer, initialState);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [fieldError, setFieldError] = useState('');

  const stateRef = useRef(state);
  const mainRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const browseButtonRef = useRef<HTMLButtonElement>(null);
  const analyseButtonRef = useRef<HTMLButtonElement>(null);
  const replacementRef = useRef<HTMLTextAreaElement>(null);
  const selectButtonRef = useRef<HTMLButtonElement>(null);
  const excludeButtonRef = useRef<HTMLButtonElement>(null);
  const documentScrollRef = useRef<HTMLDivElement>(null);
  const findingsListRef = useRef<HTMLDivElement>(null);
  const allFilterRef = useRef<HTMLButtonElement>(null);
  const unselectedFilterRef = useRef<HTMLButtonElement>(null);
  const downloadPdfButtonRef = useRef<HTMLButtonElement>(null);

  const mountedRef = useRef(false);
  const validationIdRef = useRef(0);
  const pollAbortRef = useRef<AbortController | null>(null);
  const timersRef = useRef(new Map<number, () => void>());
  const { info: showToast } = useToast();

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    mountedRef.current = true;
    const preventDrop = (event: Event) => event.preventDefault();
    const timers = timersRef.current;
    window.addEventListener('dragover', preventDrop);
    window.addEventListener('drop', preventDrop);

    return () => {
      mountedRef.current = false;
      pollAbortRef.current?.abort();
      pollAbortRef.current = null;
      window.removeEventListener('dragover', preventDrop);
      window.removeEventListener('drop', preventDrop);
      for (const [timer, callback] of timers) {
        window.clearTimeout(timer);
        callback();
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const fileUrl = state.fileUrl;
    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [state.fileUrl]);

  const schedule = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timersRef.current.delete(timer);
      callback();
    }, delay);
    timersRef.current.set(timer, callback);
    return timer;
  }, []);

  const hasUnsaved = useMemo(
    () => state.findings.some((finding) => finding.draft !== finding.replacement),
    [state.findings],
  );

  const { sessionId, sessionToken } = state;
  const loadPagePreview = useMemo(() => {
    if (!sessionId || !sessionToken) return null;
    return (page: number, signal: AbortSignal) =>
      fetchPagePreview(sessionId, sessionToken, page, storageBaseUrl, signal);
  }, [sessionId, sessionToken, storageBaseUrl]);

  function announce(message: string) {
    setAnnouncement(message);
  }

  function focusMain() {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function applySelectedFile(file: File, sample = false) {
    const fileUrl = URL.createObjectURL(file);
    validationIdRef.current += 1;
    setFieldError('');
    dispatch({ type: 'file_selected', file, fileUrl, sample });
  }

  function resetValidationState() {
    validationIdRef.current += 1;
    setFieldError('');
  }

  function setMode(mode: SanitisationMode) {
    dispatch({ type: 'mode_changed', mode });
  }

  function setSearchQuery(query: string) {
    dispatch({ type: 'search_changed', query });
  }

  function setFilter(filter: 'all' | 'unselected') {
    dispatch({ type: 'filter_changed', filter });
    const targetRef = filter === 'all' ? allFilterRef : unselectedFilterRef;
    schedule(() => targetRef.current?.focus(), 0);
  }

  function setConfirmed(confirmed: boolean) {
    dispatch({ type: 'confirmation_changed', confirmed });
  }

  function loadSample() {
    applySelectedFile(createSamplePdf(), true);
    schedule(() => analyseButtonRef.current?.focus(), 0);
  }

  async function acceptFile(file: File | undefined) {
    const current = stateRef.current;
    if (!file || current.busy) return;
    const requestId = ++validationIdRef.current;
    dispatch({ type: 'error_set', error: '' });

    const validationError = validatePdfSelection(file);
    if (validationError) {
      dispatch({ type: 'error_set', error: validationError });
      announce(validationError);
      return;
    }

    let header: string;
    try {
      header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
    } catch {
      if (mountedRef.current) {
        const readError = 'This file could not be read. Please choose the PDF again.';
        dispatch({ type: 'error_set', error: readError });
        announce(readError);
      }
      return;
    }

    const afterRead = stateRef.current;
    if (
      !mountedRef.current ||
      requestId !== validationIdRef.current ||
      afterRead.busy ||
      afterRead.step !== 1
    ) {
      return;
    }

    if (header !== '%PDF-') {
      const formatError =
        'This file does not appear to be a PDF. Please choose a valid PDF document.';
      dispatch({ type: 'error_set', error: formatError });
      announce(formatError);
      return;
    }

    try {
      if (afterRead.file && afterRead.sessionId && afterRead.sessionToken) {
        await deleteServerDocument(afterRead.sessionId, afterRead.sessionToken);
      }
      if (!mountedRef.current || requestId !== validationIdRef.current) return;
      applySelectedFile(file);
      announce(`${file.name} is ready to analyse.`);
    } catch (error) {
      if (mountedRef.current) {
        const message = getErrorMessage(
          error,
          'The previous document could not be replaced. Please try again.',
        );
        dispatch({ type: 'error_set', error: message });
        announce(message);
      }
    }
  }

  async function createSession(withSample: boolean) {
    const current = stateRef.current;
    if (current.busy) return;
    dispatch({ type: 'busy_started' });
    announce('Creating a private session.');
    try {
      const result = await createServerSession(current.mode);
      if (!mountedRef.current) return;
      const sample = withSample ? createSamplePdf() : null;
      const fileUrl = sample ? URL.createObjectURL(sample) : null;
      dispatch({
        type: 'session_created',
        sessionId: result.id,
        sessionToken: result.token,
        sample,
        fileUrl,
      });
      announce('Private session created. Add a PDF to continue.');
    } catch (error) {
      if (mountedRef.current) {
        dispatch({ type: 'error_set', error: getErrorMessage(error) });
      }
    } finally {
      if (mountedRef.current) {
        dispatch({ type: 'busy_finished' });
        focusMain();
      }
    }
  }

  async function analyse(rescan = false) {
    const current = stateRef.current;
    const currentHasUnsaved = current.findings.some(
      (finding) => finding.draft !== finding.replacement,
    );
    if (current.busy || !current.sessionId || !current.file || currentHasUnsaved) return;
    dispatch({ type: 'busy_started' });
    announce(rescan ? 'Rescanning this PDF.' : 'Uploading and analysing this PDF.');
    try {
      let fileId = current.fileId;
      if (!fileId) {
        if (!current.sessionToken) {
          throw new Error('This session has expired. Start again to continue.');
        }
        let result;
        try {
          result = await uploadDocument(
            current.sessionId,
            current.sessionToken,
            current.file,
            storageBaseUrl,
          );
        } catch (error) {
          if (!(error instanceof SanitiserApiError && error.status === 409)) throw error;
          await deleteServerDocument(current.sessionId, current.sessionToken);
          result = await uploadDocument(
            current.sessionId,
            current.sessionToken,
            current.file,
            storageBaseUrl,
          );
        }
        if (!mountedRef.current) return;
        fileId = result.documentId;
        dispatch({ type: 'file_uploaded', fileId });
      }
      if (!current.sessionToken) {
        throw new Error('This session has expired. Start again to continue.');
      }
      announce('Checking the PDF for supported personal details.');
      const job = await startAnalysis(current.sessionId, current.sessionToken);
      pollAbortRef.current?.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;
      const result = await waitForJob<AnalysisResult>(
        current.sessionId,
        current.sessionToken,
        job.jobId,
        undefined,
        controller.signal,
      );
      if (!mountedRef.current) return;
      dispatch({ type: 'analysis_completed', result });
      announce(
        `${result.findings.length} text matches returned. Review each finding and the full PDF.`,
      );
      if (rescan) {
        showToast('Rescan complete. Saved edits were retained for matching text matches.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (mountedRef.current) {
        dispatch({ type: 'error_set', error: getErrorMessage(error) });
      }
    } finally {
      if (mountedRef.current) {
        dispatch({ type: 'busy_finished' });
        focusMain();
      }
    }
  }

  function saveFindingValue(current: WorkflowState) {
    const target = current.findings.find((item) => item.id === current.selected);
    const resolved = resolveFindingSave(target, current.mode);
    if (!resolved.finding) {
      if (resolved.error) {
        setFieldError(resolved.error);
        replacementRef.current?.focus();
      }
      return null;
    }
    setFieldError('');
    return resolved.finding;
  }

  async function commitFindingChange(
    getNextStatus?: (status: FindingStatus) => FindingStatus,
    onSaved?: (nextStatus: FindingStatus, mode: SanitisationMode) => void,
  ) {
    const current = stateRef.current;
    if (current.busy) return;
    const savedFinding = saveFindingValue(current);
    if (!savedFinding) return;
    const nextStatus = getNextStatus ? getNextStatus(savedFinding.status) : savedFinding.status;
    const updatedFinding = getNextStatus ? { ...savedFinding, status: nextStatus } : savedFinding;
    const findings = current.findings.map((item) =>
      item.id === updatedFinding.id ? updatedFinding : item,
    );

    if (!current.sessionId || !current.sessionToken) {
      dispatch({
        type: 'error_set',
        error: 'This session has expired. Start again to continue.',
      });
      return;
    }
    dispatch({ type: 'busy_started' });
    try {
      const result = await saveReview(
        current.sessionId,
        current.sessionToken,
        current.revision,
        findings,
      );
      if (!mountedRef.current) return;
      dispatch({ type: 'review_saved', findings, revision: result.revision });
      onSaved?.(nextStatus, current.mode);
    } catch (error) {
      if (mountedRef.current) {
        dispatch({ type: 'busy_failed', error: getErrorMessage(error) });
      }
    }
  }

  async function toggleSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await commitFindingChange(
      (status) => (status === 'selected' ? 'unselected' : 'selected'),
      (nextStatus, mode) => {
        schedule(() => selectButtonRef.current?.focus(), 0);
        showToast(getFindingStatusToastMessage(nextStatus, mode));
      },
    );
  }

  async function excludeFinding() {
    await commitFindingChange(
      (status) => (status === 'excluded' ? 'unselected' : 'excluded'),
      (nextStatus, mode) => {
        schedule(() => excludeButtonRef.current?.focus(), 0);
        showToast(getFindingStatusToastMessage(nextStatus, mode));
      },
    );
  }

  async function saveDraft() {
    await commitFindingChange(undefined, () => {
      showToast('Replacement saved.');
    });
  }

  function selectFinding(id: string) {
    if (stateRef.current.busy) return;
    const documentTop = documentScrollRef.current?.scrollTop ?? 0;
    const findingsTop = findingsListRef.current?.scrollTop ?? 0;
    dispatch({ type: 'finding_selected', id });
    requestAnimationFrame(() => {
      if (documentScrollRef.current) documentScrollRef.current.scrollTop = documentTop;
      if (findingsListRef.current) findingsListRef.current.scrollTop = findingsTop;
    });
  }

  function updateDraft(value: string) {
    setFieldError('');
    dispatch({ type: 'draft_updated', value });
  }

  async function removeFile() {
    const current = stateRef.current;
    if (current.busy) return;
    if (current.sessionId && current.sessionToken) {
      dispatch({ type: 'busy_started' });
      try {
        await deleteServerDocument(current.sessionId, current.sessionToken);
      } catch (error) {
        if (mountedRef.current) {
          dispatch({ type: 'busy_failed', error: getErrorMessage(error) });
        }
        return;
      }
      if (!mountedRef.current) return;
    }
    resetValidationState();
    dispatch({ type: 'file_removed' });
    schedule(() => browseButtonRef.current?.focus(), 0);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (stateRef.current.busy) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 1) {
      dispatch({ type: 'error_set', error: 'Please choose one PDF at a time.' });
    } else {
      void acceptFile(files[0]);
    }
  }

  function backToMode() {
    const current = stateRef.current;
    pollAbortRef.current?.abort();
    pollAbortRef.current = null;
    if (current.sessionId && current.sessionToken) {
      void deleteServerSession(current.sessionId, current.sessionToken).catch(() => undefined);
    }
    resetValidationState();
    dispatch({ type: 'returned_to_mode' });
    focusMain();
  }

  function backToUpload() {
    if (hasUnsaved) return;
    dispatch({ type: 'returned_to_upload' });
    focusMain();
  }

  function backToReview() {
    dispatch({ type: 'returned_to_review' });
    focusMain();
  }

  function proceedToApproval() {
    if (hasUnsaved) return;
    dispatch({ type: 'proceeded_to_approval' });
    focusMain();
  }

  async function approve() {
    const current = stateRef.current;
    if (current.busy || !current.confirmed || !current.sessionId || !current.sessionToken) return;
    dispatch({ type: 'busy_started' });
    try {
      const job = await startApproval(current.sessionId, current.sessionToken, current.revision);
      pollAbortRef.current?.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;
      const result = await waitForJob<{
        jobId: string;
        status: 'completed';
        receiptId: string;
      }>(current.sessionId, current.sessionToken, job.jobId, undefined, controller.signal);
      if (!mountedRef.current) return;
      dispatch({ type: 'export_approved', receiptId: result.receiptId, exportJobId: job.jobId });
      announce('The sanitised PDF is ready to download.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (mountedRef.current) {
        dispatch({ type: 'error_set', error: getErrorMessage(error) });
      }
    } finally {
      if (mountedRef.current) {
        dispatch({ type: 'busy_finished' });
        focusMain();
      }
    }
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    schedule(() => URL.revokeObjectURL(url), 1000);
  }

  async function downloadUpdatedPdf() {
    const current = stateRef.current;
    if (!current.sessionId || !current.sessionToken || !current.exportJobId || !current.file)
      return;
    try {
      const pdf = await downloadExport(
        current.sessionId,
        current.sessionToken,
        current.exportJobId,
        storageBaseUrl,
      );
      downloadBlob(pdf, buildSanitisedFilename(current.file.name, '.sanitised.pdf'));
      showToast('Sanitised PDF downloaded. The original upload remains unchanged.');
    } catch (error) {
      dispatch({ type: 'error_set', error: getErrorMessage(error) });
      schedule(() => downloadPdfButtonRef.current?.focus(), 0);
    }
  }

  function downloadPlan() {
    const current = stateRef.current;
    if (!current.file) return;
    const plan = buildReviewPlanPayload(current);
    downloadBlob(
      new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
      buildSanitisedFilename(current.file.name, '.review-plan.json'),
    );
    showToast('Review plan downloaded. It contains the original text matches.');
  }

  async function restart() {
    const current = stateRef.current;
    if (current.busy) return;
    pollAbortRef.current?.abort();
    pollAbortRef.current = null;
    dispatch({ type: 'busy_started' });
    if (current.sessionId && current.sessionToken) {
      try {
        await deleteServerSession(current.sessionId, current.sessionToken);
      } catch (error) {
        if (!(error instanceof SanitiserApiError && error.status === 401)) {
          if (mountedRef.current) {
            dispatch({ type: 'busy_failed', error: getErrorMessage(error) });
          }
          return;
        }
      }
    }
    if (!mountedRef.current) return;
    resetValidationState();
    dispatch({ type: 'workflow_restarted' });
    focusMain();
  }

  return {
    state,
    sessionAvailable: Boolean(state.sessionId && state.sessionToken),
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
  };
}
