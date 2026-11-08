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
import { sampleFindings, type SampleFinding } from '../../../data/sampleFindings';
import { createSamplePdf } from '../samplePdf';
import { initialState, type Finding, type FindingStatus, type WorkflowState } from '../types';

const maximumPdfSize = 20 * 1024 * 1024;
const simulatedRequestError =
  'The simulated request failed. Your work is still here. Please try again.';

export function useSanitiserWorkflow() {
  const [state, setState] = useState(initialState);
  const [failNext, setFailNext] = useState(false);
  const [emptyNext, setEmptyNext] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [fieldError, setFieldError] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replacementRef = useRef<HTMLTextAreaElement>(null);
  const mountedRef = useRef(false);
  const validationIdRef = useRef(0);
  const timersRef = useRef(new Map<number, () => void>());
  const failNextRef = useRef(false);
  const emptyNextRef = useRef(false);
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

  const simulateRequest = useCallback(
    async <T>(factory: () => T, delay = 850): Promise<T> => {
      const shouldFail = failNextRef.current;
      failNextRef.current = false;
      setFailNext(false);
      await new Promise<void>((resolve) => schedule(resolve, delay));
      if (!mountedRef.current) throw new Error('The demo session has ended.');
      if (shouldFail) throw new Error(simulatedRequestError);
      return factory();
    },
    [schedule],
  );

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
      selected: null,
      nativeViewer: false,
      confirmed: false,
      zoom: 100,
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
      selected: null,
      nativeViewer: false,
      confirmed: false,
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
    announce('Creating a simulated session.');
    try {
      const result = await simulateRequest(() => ({
        sessionId: `demo-${state.mode === 'redaction' ? 'red' : 'anon'}-${crypto.randomUUID().slice(0, 8)}`,
      }));
      if (!mountedRef.current) return;
      const sample = withSample ? createSamplePdf() : null;
      const fileUrl = sample ? URL.createObjectURL(sample) : null;
      updateState({
        sessionId: result.sessionId,
        step: 1,
        file: sample,
        fileUrl,
        sample: Boolean(sample),
        fileId: null,
        error: '',
      });
      announce('Demo session created. Upload a PDF to continue.');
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

  function mergeFindings(incoming: SampleFinding[]) {
    const previous = new Map(state.findings.map((finding) => [finding.id, finding]));
    const findings = incoming.map((finding): Finding => {
      const existing = previous.get(finding.id);
      if (existing) return existing;
      const replacement =
        state.mode === 'redaction' ? finding.redactionValue : finding.anonymisationValue;
      return { ...finding, replacement, draft: replacement, status: 'unselected' };
    });
    const selected = findings.some((finding) => finding.id === state.selected)
      ? state.selected
      : (findings[0]?.id ?? null);
    updateState({ findings, selected });
  }

  async function analyse(rescan = false) {
    if (state.busy || !state.sessionId || !state.file || hasUnsaved) return;
    updateState({ busy: true, error: '' });
    announce(rescan ? 'Rescanning the sample findings.' : 'Simulating document upload.');
    try {
      let fileId = state.fileId;
      if (!fileId) {
        const result = await simulateRequest(() => {
          if (!state.sessionId || !state.file) {
            throw new Error('Choose a mode and a PDF before continuing.');
          }
          return { fileId: `file-${crypto.randomUUID().slice(0, 8)}` };
        });
        if (!mountedRef.current) return;
        fileId = result.fileId;
        updateState({ fileId });
      }
      announce('Simulating document analysis.');
      const result = await simulateRequest(() => {
        const empty = emptyNextRef.current;
        emptyNextRef.current = false;
        setEmptyNext(false);
        return {
          findings: empty
            ? []
            : sampleFindings.map((finding) => ({
                ...finding,
                replacement:
                  state.mode === 'redaction' ? finding.redactionValue : finding.anonymisationValue,
              })),
        };
      }, 1600);
      if (!mountedRef.current) return;
      mergeFindings(result.findings);
      updateState({ step: 2, confirmed: false });
      announce(`${result.findings.length} sample findings returned. Review findings is ready.`);
      if (rescan)
        showToast('Demo rescan complete. Saved edits were retained for matching findings.');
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
    const replacement = finding.draft.trim();
    if (!replacement) {
      setFieldError('Enter a value before saving this finding.');
      replacementRef.current?.focus();
      return null;
    }
    setFieldError('');
    const valueKey = state.mode === 'redaction' ? 'redactionValue' : 'anonymisationValue';
    return { ...finding, replacement, draft: replacement, [valueKey]: replacement };
  }

  function toggleSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.busy) return;
    const savedFinding = saveFindingValue();
    if (!savedFinding) return;
    const nextStatus: FindingStatus =
      savedFinding.status === 'selected' ? 'unselected' : 'selected';
    setState((current) => ({
      ...current,
      findings: current.findings.map((item) =>
        item.id === savedFinding.id ? { ...savedFinding, status: nextStatus } : item,
      ),
      confirmed: false,
    }));
    schedule(
      () => document.querySelector<HTMLButtonElement>('.editor-status-actions button')?.focus(),
      0,
    );
    showToast(
      nextStatus === 'selected'
        ? 'Finding selected. Its saved value is applied in the interactive preview.'
        : 'Finding unselected. Its original value is shown in the interactive preview.',
    );
  }

  function excludeFinding() {
    if (state.busy) return;
    const savedFinding = saveFindingValue();
    if (!savedFinding) return;
    const nextStatus: FindingStatus =
      savedFinding.status === 'excluded' ? 'unselected' : 'excluded';
    setState((current) => ({
      ...current,
      findings: current.findings.map((item) =>
        item.id === savedFinding.id ? { ...savedFinding, status: nextStatus } : item,
      ),
      confirmed: false,
    }));
    schedule(
      () => document.querySelector<HTMLButtonElement>('[data-action="exclude-finding"]')?.focus(),
      0,
    );
    showToast(
      nextStatus === 'excluded'
        ? 'Finding excluded. Its original value will be kept.'
        : 'Finding unselected. Its original value is shown in the interactive preview.',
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
      replacementRef.current?.focus({ preventScroll: window.innerWidth > 700 });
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

  function removeFile() {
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
    clearFile();
    updateState({ step: 0, sessionId: null, error: '' });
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

  function zoom(direction: -1 | 1) {
    updateState({ zoom: Math.max(75, Math.min(150, state.zoom + direction * 25)) });
  }

  function toggleViewer() {
    updateState({ nativeViewer: !state.nativeViewer });
    schedule(
      () => document.querySelector<HTMLButtonElement>('[data-action="toggle-viewer"]')?.focus(),
      0,
    );
  }

  async function approve() {
    if (state.busy || !state.confirmed) return;
    updateState({ busy: true, error: '' });
    try {
      const result = await simulateRequest(() => ({
        receiptId: `demo-approved-${crypto.randomUUID().slice(0, 8)}`,
      }));
      if (!mountedRef.current) return;
      updateState({ receiptId: result.receiptId, approved: true });
      announce(
        state.sample
          ? 'Demo plan approved. You can download the updated sample PDF.'
          : 'Demo plan approved. The uploaded PDF remains unchanged.',
      );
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

  function downloadUpdatedPdf() {
    if (!state.sample || !state.file) return;
    try {
      const reviewed = new Map(state.findings.map((finding) => [finding.id, finding]));
      const outputFindings = sampleFindings.map((original) => {
        const finding = reviewed.get(original.id);
        return {
          ...original,
          value: finding?.status === 'selected' ? finding.replacement : original.value,
        };
      });
      const file = createSamplePdf(outputFindings);
      downloadBlob(file, `${state.file.name.replace(/\.pdf$/i, '')}.updated.pdf`);
      showToast('Updated sample PDF downloaded. The source PDF is unchanged.');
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
      prototype: true,
      warning:
        'Simulated findings and review decisions. The source PDF has not been sanitised or changed.',
      sessionId: state.sessionId,
      receiptId: state.receiptId,
      mode: state.mode,
      document: state.file.name,
      findingsSource: 'local fixture, not extracted from the document',
      exportScope: 'all-findings',
      findings: state.findings.map(
        ({ id, type, value, replacement, anonymisationValue, redactionValue, status, line }) => ({
          id,
          type,
          original: value,
          replacement,
          anonymisationValue: status !== 'unselected' ? anonymisationValue : null,
          redactionValue: status !== 'unselected' ? redactionValue : null,
          included: status === 'selected',
          reviewed: status !== 'unselected',
          status,
          sampleLocation: { page: 1, description: line },
        }),
      ),
    };
    downloadBlob(
      new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
      `${state.file.name.replace(/\.pdf$/i, '')}.review-plan.json`,
    );
    showToast('Demo review plan downloaded. The PDF is unchanged.');
  }

  function restart() {
    clearFile();
    setState({ ...initialState, mode: state.mode });
    setFieldError('');
    focusMain();
  }

  return {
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
    setFailNext: (value: boolean) => {
      failNextRef.current = value;
      setFailNext(value);
    },
    setEmptyNext: (value: boolean) => {
      emptyNextRef.current = value;
      setEmptyNext(value);
    },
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
  };
}
