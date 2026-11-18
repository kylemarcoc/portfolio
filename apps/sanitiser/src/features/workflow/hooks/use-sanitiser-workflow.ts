'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import { useToast } from '@portfolio/ui';
import { createSamplePdf } from '../../../lib/utils';
import {
  initialState,
  type AnalysisResult,
  type Finding,
  type FindingStatus,
  type WorkflowState,
} from '../types';
import {
  SanitiserApiError,
  createServerSession,
  deleteServerDocument,
  deleteServerSession,
  downloadExport,
  saveReview,
  startAnalysis,
  startApproval,
  uploadDocument,
  waitForJob,
} from '../client';
import {
  buildReviewPlanPayload,
  buildSanitisedFilename,
  mergeRescannedFindings,
  resolveFindingSave,
  validatePdfSelection,
} from '../workflow-helpers';

export function useSanitiserWorkflow() {
  const [state, setState] = useState(initialState);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [fieldError, setFieldError] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replacementRef = useRef<HTMLTextAreaElement>(null);
  const mountedRef = useRef(false);
  const validationIdRef = useRef(0);
  const pollAbortRef = useRef<AbortController | null>(null);
  const timersRef = useRef(new Map<number, () => void>());
  const { info: showToast } = useToast();

  const updateState = useCallback((updates: Partial<WorkflowState>) => {
    setState((current) => ({ ...current, ...updates }));
  }, []);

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

  function announce(message: string) {
    setAnnouncement(message);
  }

  function focusMain() {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function setFile(file: File, sample = false) {
    const fileUrl = URL.createObjectURL(file);
    validationIdRef.current += 1;
    setFieldError('');
    updateState({
      file,
      fileUrl,
      fileId: null,
      sample,
      findings: [],
      revision: 0,
      previewVersion: 0,
      pageCount: 0,
      pageSizes: [],
      warnings: [],
      selected: null,
      confirmed: false,
      filter: 'all',
      query: '',
      error: '',
    });
  }

  function clearFile() {
    validationIdRef.current += 1;
    setFieldError('');
    updateState({
      file: null,
      fileUrl: null,
      fileId: null,
      sample: false,
      findings: [],
      revision: 0,
      previewVersion: 0,
      pageCount: 0,
      pageSizes: [],
      warnings: [],
      selected: null,
      confirmed: false,
      approved: false,
      receiptId: null,
      exportJobId: null,
    });
  }

  async function acceptFile(file: File | undefined) {
    if (!file || state.busy) return;
    const requestId = ++validationIdRef.current;
    updateState({ error: '' });

    const validationError = validatePdfSelection(file);
    if (validationError) {
      updateState({ error: validationError });
      announce(validationError);
      return;
    }

    let header: string;
    try {
      header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
    } catch {
      if (mountedRef.current) {
        const readError = 'This file could not be read. Please choose the PDF again.';
        updateState({ error: readError });
        announce(readError);
      }
      return;
    }

    if (
      !mountedRef.current ||
      requestId !== validationIdRef.current ||
      state.busy ||
      state.step !== 1
    ) {
      return;
    }

    if (header !== '%PDF-') {
      const formatError =
        'This file does not appear to be a PDF. Please choose a valid PDF document.';
      updateState({ error: formatError });
      announce(formatError);
      return;
    }

    try {
      if (state.file && state.sessionId && state.sessionToken) {
        await deleteServerDocument(state.sessionId, state.sessionToken);
      }
      if (!mountedRef.current || requestId !== validationIdRef.current) return;
      setFile(file);
      announce(`${file.name} is ready to analyse.`);
    } catch (error) {
      if (mountedRef.current) {
        const message =
          error instanceof Error
            ? error.message
            : 'The previous document could not be replaced. Please try again.';
        updateState({ error: message });
        announce(message);
      }
    }
  }

  async function createSession(withSample: boolean) {
    if (state.busy) return;
    updateState({ busy: true, error: '' });
    announce('Creating a private session.');
    try {
      const result = await createServerSession(state.mode);
      if (!mountedRef.current) return;
      const sample = withSample ? createSamplePdf() : null;
      const fileUrl = sample ? URL.createObjectURL(sample) : null;
      updateState({
        sessionId: result.id,
        sessionToken: result.token,
        step: 1,
        file: sample,
        fileUrl,
        sample: Boolean(sample),
        fileId: null,
        revision: 0,
        previewVersion: 0,
        pageCount: 0,
        pageSizes: [],
        warnings: [],
        error: '',
      });
      announce('Private session created. Add a PDF to continue.');
    } catch (error) {
      if (mountedRef.current) {
        updateState({ error: error instanceof Error ? error.message : String(error) });
      }
    } finally {
      if (mountedRef.current) {
        updateState({ busy: false });
        focusMain();
      }
    }
  }

  async function analyse(rescan = false) {
    if (state.busy || !state.sessionId || !state.file || hasUnsaved) return;
    updateState({ busy: true, error: '' });
    announce(rescan ? 'Rescanning this PDF.' : 'Uploading and analysing this PDF.');
    try {
      let fileId = state.fileId;
      if (!fileId) {
        if (!state.sessionToken) {
          throw new Error('This session has expired. Start again to continue.');
        }
        let result;
        try {
          result = await uploadDocument(state.sessionId, state.sessionToken, state.file);
        } catch (error) {
          if (!(error instanceof SanitiserApiError && error.status === 409)) throw error;
          await deleteServerDocument(state.sessionId, state.sessionToken);
          result = await uploadDocument(state.sessionId, state.sessionToken, state.file);
        }
        if (!mountedRef.current) return;
        fileId = result.documentId;
        updateState({ fileId });
      }
      if (!state.sessionToken) {
        throw new Error('This session has expired. Start again to continue.');
      }
      announce('Checking the PDF for supported personal details.');
      const job = await startAnalysis(state.sessionId, state.sessionToken);
      pollAbortRef.current?.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;
      const result = await waitForJob<AnalysisResult>(
        state.sessionId,
        state.sessionToken,
        job.jobId,
        undefined,
        controller.signal,
      );
      if (!mountedRef.current) return;
      setState((current) => {
        const merged = mergeRescannedFindings(current.findings, result.findings, current.selected);
        return {
          ...current,
          ...merged,
          step: 2,
          confirmed: false,
          revision: result.revision,
          previewVersion: current.previewVersion + 1,
          pageCount: result.pageCount,
          pageSizes: result.pageSizes,
          warnings: result.warnings,
        };
      });
      announce(
        `${result.findings.length} text matches returned. Review each finding and the full PDF.`,
      );
      if (rescan) {
        showToast('Rescan complete. Saved edits were retained for matching text matches.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (mountedRef.current) {
        updateState({ error: error instanceof Error ? error.message : String(error) });
      }
    } finally {
      if (mountedRef.current) {
        updateState({ busy: false });
        focusMain();
      }
    }
  }

  function saveFindingValue() {
    const target = state.findings.find((item) => item.id === state.selected);
    const resolved = resolveFindingSave(target, state.mode);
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

  async function submitFindingsUpdate(findings: Finding[], onSaved: () => void) {
    if (!state.sessionId || !state.sessionToken) {
      updateState({ error: 'This session has expired. Start again to continue.' });
      return;
    }
    updateState({ busy: true, error: '' });
    try {
      const result = await saveReview(
        state.sessionId,
        state.sessionToken,
        state.revision,
        findings,
      );
      if (!mountedRef.current) return;
      updateState({ findings, revision: result.revision, confirmed: false, busy: false });
      onSaved();
    } catch (error) {
      if (mountedRef.current) {
        updateState({
          busy: false,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  async function toggleSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.busy) return;
    const savedFinding = saveFindingValue();
    if (!savedFinding) return;
    const nextStatus: FindingStatus =
      savedFinding.status === 'selected' ? 'unselected' : 'selected';
    const findings = state.findings.map((item) =>
      item.id === savedFinding.id ? { ...savedFinding, status: nextStatus } : item,
    );
    await submitFindingsUpdate(findings, () => {
      schedule(
        () => document.querySelector<HTMLButtonElement>('.editor-status-actions button')?.focus(),
        0,
      );
      showToast(
        nextStatus === 'selected'
          ? state.mode === 'redaction'
            ? 'Finding selected. A black bar will cover it in the export.'
            : 'Finding selected. Its saved replacement will be applied to the export.'
          : 'Finding unselected. The original value will remain in the export.',
      );
    });
  }

  async function excludeFinding() {
    if (state.busy) return;
    const savedFinding = saveFindingValue();
    if (!savedFinding) return;
    const nextStatus: FindingStatus =
      savedFinding.status === 'excluded' ? 'unselected' : 'excluded';
    const findings = state.findings.map((item) =>
      item.id === savedFinding.id ? { ...savedFinding, status: nextStatus } : item,
    );
    await submitFindingsUpdate(findings, () => {
      schedule(
        () => document.querySelector<HTMLButtonElement>('[data-action="exclude-finding"]')?.focus(),
        0,
      );
      showToast(
        nextStatus === 'excluded'
          ? 'Finding excluded. Its original value will be kept.'
          : 'Finding unselected. The original value will remain in the export.',
      );
    });
  }

  async function saveDraft() {
    if (state.busy) return;
    const savedFinding = saveFindingValue();
    if (!savedFinding) return;
    const findings = state.findings.map((item) =>
      item.id === savedFinding.id ? savedFinding : item,
    );
    await submitFindingsUpdate(findings, () => {
      showToast('Replacement saved.');
    });
  }

  function selectFinding(id: string) {
    if (state.busy) return;
    const documentScroll = document.querySelector<HTMLElement>('#document-scroll');
    const findingsList = document.querySelector<HTMLElement>('#findings-list');
    const documentTop = documentScroll?.scrollTop ?? 0;
    const findingsTop = findingsList?.scrollTop ?? 0;
    updateState({ selected: id });
    requestAnimationFrame(() => {
      const scroll = document.querySelector<HTMLElement>('#document-scroll');
      const list = document.querySelector<HTMLElement>('#findings-list');
      if (scroll) scroll.scrollTop = documentTop;
      if (list) list.scrollTop = findingsTop;
    });
  }

  function updateDraft(value: string) {
    setFieldError('');
    updateState({
      findings: state.findings.map((finding) =>
        finding.id === state.selected ? { ...finding, draft: value } : finding,
      ),
    });
  }

  async function removeFile() {
    if (state.busy) return;
    if (state.sessionId && state.sessionToken) {
      updateState({ busy: true, error: '' });
      try {
        await deleteServerDocument(state.sessionId, state.sessionToken);
      } catch (error) {
        if (mountedRef.current) {
          updateState({
            busy: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
        return;
      }
      if (!mountedRef.current) return;
    }
    clearFile();
    updateState({ busy: false, error: '' });
    schedule(() => document.querySelector<HTMLButtonElement>('.dropzone button')?.focus(), 0);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (state.busy) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 1) {
      updateState({ error: 'Please choose one PDF at a time.' });
    } else {
      void acceptFile(files[0]);
    }
  }

  function backToMode() {
    pollAbortRef.current?.abort();
    pollAbortRef.current = null;
    if (state.sessionId && state.sessionToken) {
      void deleteServerSession(state.sessionId, state.sessionToken).catch(() => undefined);
    }
    clearFile();
    updateState({ busy: false, step: 0, sessionId: null, sessionToken: null, error: '' });
    focusMain();
  }

  function backToUpload() {
    if (hasUnsaved) return;
    updateState({ step: 1, error: '' });
    focusMain();
  }

  function backToReview() {
    updateState({ step: 2, confirmed: false, error: '' });
    focusMain();
  }

  function proceedToApproval() {
    if (hasUnsaved) return;
    updateState({ step: 3, confirmed: false, error: '' });
    focusMain();
  }

  async function approve() {
    if (state.busy || !state.confirmed || !state.sessionId || !state.sessionToken) return;
    updateState({ busy: true, error: '' });
    try {
      const job = await startApproval(state.sessionId, state.sessionToken, state.revision);
      pollAbortRef.current?.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;
      const result = await waitForJob<{
        jobId: string;
        status: 'completed';
        receiptId: string;
      }>(state.sessionId, state.sessionToken, job.jobId, undefined, controller.signal);
      if (!mountedRef.current) return;
      updateState({ receiptId: result.receiptId, exportJobId: job.jobId, approved: true });
      announce('The sanitised PDF is ready to download.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (mountedRef.current) {
        updateState({ error: error instanceof Error ? error.message : String(error) });
      }
    } finally {
      if (mountedRef.current) {
        updateState({ busy: false });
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
    if (!state.sessionId || !state.sessionToken || !state.exportJobId || !state.file) return;
    try {
      const pdf = await downloadExport(state.sessionId, state.sessionToken, state.exportJobId);
      downloadBlob(pdf, buildSanitisedFilename(state.file.name, '.sanitised.pdf'));
      showToast('Sanitised PDF downloaded. The original upload remains unchanged.');
    } catch (error) {
      updateState({ error: error instanceof Error ? error.message : String(error) });
      schedule(
        () => document.querySelector<HTMLButtonElement>('.success-actions button')?.focus(),
        0,
      );
    }
  }

  function downloadPlan() {
    if (!state.file) return;
    const plan = buildReviewPlanPayload(state);
    downloadBlob(
      new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
      buildSanitisedFilename(state.file.name, '.review-plan.json'),
    );
    showToast('Review plan downloaded. It contains the original text matches.');
  }

  async function restart() {
    if (state.busy) return;
    pollAbortRef.current?.abort();
    pollAbortRef.current = null;
    updateState({ busy: true, error: '' });
    if (state.sessionId && state.sessionToken) {
      try {
        await deleteServerSession(state.sessionId, state.sessionToken);
      } catch (error) {
        if (!(error instanceof SanitiserApiError && error.status === 401)) {
          if (mountedRef.current) {
            updateState({
              busy: false,
              error: error instanceof Error ? error.message : String(error),
            });
          }
          return;
        }
      }
    }
    if (!mountedRef.current) return;
    clearFile();
    setState({ ...initialState, mode: state.mode });
    setFieldError('');
    focusMain();
  }

  return {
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
  };
}
