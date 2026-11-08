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
import { initialState, type Finding, type FindingStatus, type WorkflowState } from '../types';

const maximumPdfSize = 20 * 1024 * 1024;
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
      pageCount: 0,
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
      pageCount: 0,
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
    if (!/\.pdf$/i.test(file.name)) {
      const error = 'Please choose a PDF document (.pdf).';
      updateState({ error });
      announce(error);
      return;
    }
    if (file.size > maximumPdfSize) {
      const error = 'This PDF is larger than 20 MB. Please choose a smaller document.';
      updateState({ error });
      announce(error);
      return;
    }

    let error = '';
    try {
      const header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
      if (
        !mountedRef.current ||
        requestId !== validationIdRef.current ||
        state.busy ||
        state.step !== 1
      ) {
        return;
      }
      if (header !== '%PDF-') {
        error = 'This file does not appear to be a PDF. Please choose a valid PDF document.';
        updateState({ error });
      } else {
        if (state.file && state.sessionId && state.sessionToken) {
          await deleteServerDocument(state.sessionId, state.sessionToken);
        }
        setFile(file);
      }
    } catch {
      if (mountedRef.current) {
        error = 'This file could not be read. Please choose the PDF again.';
        updateState({ error });
      }
    }
    if (!mountedRef.current) return;
    announce(error || `${file.name} is ready to analyse.`);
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
        pageCount: 0,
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

  function mergeFindings(incoming: Finding[]) {
    const previous = new Map(state.findings.map((finding) => [finding.id, finding]));
    const findings = incoming.map((finding): Finding => {
      const existing = previous.get(finding.id);
      if (existing) return existing;
      return { ...finding, draft: finding.replacement, status: finding.status ?? 'unselected' };
    });
    const selected = findings.some((finding) => finding.id === state.selected)
      ? state.selected
      : (findings[0]?.id ?? null);
    updateState({ findings, selected });
  }

  async function analyse(rescan = false) {
    if (state.busy || !state.sessionId || !state.file || hasUnsaved) return;
    updateState({ busy: true, error: '' });
    announce(rescan ? 'Rescanning this PDF.' : 'Uploading and analysing this PDF.');
    try {
      let fileId = state.fileId;
      if (!fileId) {
        if (!state.sessionToken)
          throw new Error('This session has expired. Start again to continue.');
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
      if (!state.sessionToken)
        throw new Error('This session has expired. Start again to continue.');
      announce('Checking the PDF for supported personal details.');
      const job = await startAnalysis(state.sessionId, state.sessionToken);
      const result = await waitForJob<AnalysisResult>(
        state.sessionId,
        state.sessionToken,
        job.jobId,
      );
      if (!mountedRef.current) return;
      mergeFindings(result.findings);
      updateState({
        step: 2,
        confirmed: false,
        revision: result.revision,
        pageCount: result.pageCount,
        pageSizes: result.pageSizes,
        warnings: result.warnings,
      });
      announce(
        `${result.findings.length} text matches returned. Review each finding and the full PDF.`,
      );
      if (rescan)
        showToast('Rescan complete. Saved edits were retained for matching text matches.');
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

  function saveFindingValue() {
    const finding = state.findings.find((item) => item.id === state.selected);
    if (!finding) return null;
    if (state.mode === 'redaction') {
      return { ...finding, replacement: '[REDACTED]', draft: '[REDACTED]' };
    }
    const replacement = finding.draft.trim();
    if (!replacement) {
      setFieldError('Enter a value before saving this finding.');
      replacementRef.current?.focus();
      return null;
    }
    setFieldError('');
    return { ...finding, replacement, draft: replacement };
  }

  async function persistReview(findings: Finding[]) {
    if (!state.sessionId || !state.sessionToken) {
      throw new Error('This session has expired. Start again to continue.');
    }
    const result = await saveReview(state.sessionId, state.sessionToken, state.revision, findings);
    if (mountedRef.current) updateState({ findings, revision: result.revision, confirmed: false });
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
    updateState({ busy: true, error: '' });
    try {
      await persistReview(findings);
    } catch (error) {
      updateState({ error: error instanceof Error ? error.message : String(error) });
      return;
    } finally {
      if (mountedRef.current) updateState({ busy: false });
    }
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
    updateState({ busy: true, error: '' });
    try {
      await persistReview(findings);
    } catch (error) {
      updateState({ error: error instanceof Error ? error.message : String(error) });
      return;
    } finally {
      if (mountedRef.current) updateState({ busy: false });
    }
    schedule(
      () => document.querySelector<HTMLButtonElement>('[data-action="exclude-finding"]')?.focus(),
      0,
    );
    showToast(
      nextStatus === 'excluded'
        ? 'Finding excluded. Its original value will be kept.'
        : 'Finding unselected. The original value will remain in the export.',
    );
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
      if (replacementRef.current) {
        replacementRef.current.focus({ preventScroll: window.innerWidth > 700 });
      } else {
        document.querySelector<HTMLButtonElement>('.editor-status-actions button')?.focus();
      }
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
    if (state.sessionId && state.sessionToken) {
      try {
        await deleteServerDocument(state.sessionId, state.sessionToken);
      } catch (error) {
        updateState({ error: error instanceof Error ? error.message : String(error) });
        return;
      }
    }
    clearFile();
    updateState({ error: '' });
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
    if (state.sessionId && state.sessionToken)
      void deleteServerSession(state.sessionId, state.sessionToken).catch(() => undefined);
    clearFile();
    updateState({ step: 0, sessionId: null, sessionToken: null, error: '' });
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
      const result = await waitForJob<{
        jobId: string;
        status: 'completed';
        receiptId: string;
      }>(state.sessionId, state.sessionToken, job.jobId);
      if (!mountedRef.current) return;
      updateState({ receiptId: result.receiptId, exportJobId: job.jobId, approved: true });
      announce('The sanitised PDF is ready to download.');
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
      downloadBlob(pdf, `${state.file.name.replace(/\.pdf$/i, '')}.sanitised.pdf`);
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
    const plan = {
      prototype: false,
      warning:
        'Automatic text matching can miss personal information. Review every page, including pages without selectable text, before sharing the downloaded document.',
      sessionId: state.sessionId,
      receiptId: state.receiptId,
      mode: state.mode,
      document: state.file.name,
      findingsSource: 'server-extracted selectable text',
      exportScope: 'all-pages; selected findings are transformed',
      findings: state.findings.map(({ id, type, value, replacement, status, page }) => ({
        id,
        type,
        original: value,
        replacement,
        included: status === 'selected',
        reviewed: status !== 'unselected',
        status,
        location: { page },
      })),
    };
    downloadBlob(
      new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
      `${state.file.name.replace(/\.pdf$/i, '')}.review-plan.json`,
    );
    showToast('Review plan downloaded. It contains the original text matches.');
  }

  async function restart() {
    if (state.busy) return;
    updateState({ busy: true, error: '' });
    if (state.sessionId && state.sessionToken) {
      try {
        await deleteServerSession(state.sessionId, state.sessionToken);
      } catch (error) {
        if (!(error instanceof SanitiserApiError && error.status === 401)) {
          updateState({
            busy: false,
            error: error instanceof Error ? error.message : String(error),
          });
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
    toggleSelection,
    excludeFinding,
    approve,
    downloadUpdatedPdf,
    downloadPlan,
    restart,
  };
}

import type {
  SanitisationMode,
  JobStatus,
  JobResult,
  CreatedSession,
  AnalysisResult,
} from '../types';
import { modeSchema, reviewSchema } from '../schemas';
import {
  createSessionAction,
  deleteSessionAction,
  deleteDocumentAction,
  analyseAction,
  reviewAction,
  approvalAction,
  jobAction,
} from '../actions';

const apiRoot = '/portfolio/sanitiser/api/v1';

export class SanitiserApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'SanitiserApiError';
  }
}

async function request<T>(path: string, token?: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  headers.set('Cache-Control', 'no-store');
  const response = await fetch(`${apiRoot}${path}`, { ...init, headers, cache: 'no-store' });
  if (!response.ok) {
    let message = 'The request failed. Your review is still available; please try again.';
    try {
      const error = (await response.json()) as { error?: unknown };
      if (typeof error.error === 'string') message = error.error;
    } catch {
      // Keep the readable fallback when a server or proxy returns a non-JSON error.
    }
    throw new SanitiserApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

export function createServerSession(mode: SanitisationMode) {
  return unwrapAction<CreatedSession>(createSessionAction(modeSchema.parse({ mode })));
}

export async function uploadDocument(sessionId: string, token: string, file: File) {
  return request<{ documentId: string; filename: string; size: number }>(
    `/sessions/${encodeURIComponent(sessionId)}/documents`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf', 'X-File-Name': encodeURIComponent(file.name) },
      body: file,
    },
  );
}

export async function deleteServerDocument(sessionId: string, token: string) {
  await unwrapAction(deleteDocumentAction({ sessionId, token }));
}

export function startAnalysis(sessionId: string, token: string) {
  return unwrapAction<{ jobId: string; status: JobStatus }>(analyseAction({ sessionId, token }));
}

export async function waitForJob<T extends JobResult>(
  sessionId: string,
  token: string,
  jobId: string,
  onStatus?: (status: JobStatus) => void,
): Promise<T> {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    const result = await unwrapAction<JobResult>(jobAction({ sessionId, token, jobId }));
    onStatus?.(result.status);
    if (result.status === 'failed') {
      throw new SanitiserApiError(result.error || 'PDF processing failed. Please try again.', 422);
    }
    if (result.status === 'completed') return result as T;
    await new Promise<void>((resolve) => window.setTimeout(resolve, 550));
  }
  throw new SanitiserApiError(
    'PDF processing is taking longer than expected. Try again in a moment.',
    408,
  );
}

export function saveReview(
  sessionId: string,
  token: string,
  revision: number,
  findings: Finding[],
) {
  return unwrapAction<{ revision: number }>(
    reviewAction(
      reviewSchema.parse({
        sessionId,
        token,
        revision,
        findings: findings.map(({ id, replacement, status }) => ({ id, replacement, status })),
      }),
    ),
  );
}

export async function fetchPagePreview(sessionId: string, token: string, page: number) {
  const response = await fetch(
    `${apiRoot}/sessions/${encodeURIComponent(sessionId)}/pages/${page}`,
    {
      headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-store' },
      cache: 'no-store',
    },
  );
  if (!response.ok) {
    let message = 'This page preview could not be loaded. Try again.';
    try {
      const error = (await response.json()) as { error?: unknown };
      if (typeof error.error === 'string') message = error.error;
    } catch {
      // Keep the readable fallback if a proxy returns a non-JSON error.
    }
    throw new SanitiserApiError(message, response.status);
  }
  return response.blob();
}

export function startApproval(sessionId: string, token: string, revision: number) {
  return unwrapAction<{ jobId: string; status: JobStatus }>(
    approvalAction({ sessionId, token, revision, confirmed: true }),
  );
}

export async function downloadExport(sessionId: string, token: string, jobId: string) {
  const result = await unwrapAction<JobResult>(jobAction({ sessionId, token, jobId }));
  if (!result.downloadUrl)
    throw new SanitiserApiError('The sanitised PDF is not ready to download.', 409);
  const headers = new Headers({ Authorization: `Bearer ${token}`, 'Cache-Control': 'no-store' });
  const response = await fetch(result.downloadUrl, { headers, cache: 'no-store' });
  if (!response.ok)
    throw new SanitiserApiError(
      'The sanitised PDF could not be downloaded. Try again.',
      response.status,
    );
  return response.blob();
}

export async function deleteServerSession(sessionId: string, token: string) {
  await unwrapAction(deleteSessionAction({ sessionId, token }));
}

async function unwrapAction<T>(pending: Promise<import('../types').ActionResult<T>>) {
  const result = await pending;
  if (!result.ok) throw new SanitiserApiError(result.error, result.status);
  return result.data;
}
