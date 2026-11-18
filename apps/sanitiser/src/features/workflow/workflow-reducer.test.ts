import { describe, expect, it } from 'vitest';
import { initialState, type AnalysisResult, type Finding, type WorkflowState } from './types';
import { workflowReducer } from './workflow-reducer';

const findingA: Finding = {
  id: 'f-1',
  category: 'Contact',
  type: 'Email address',
  value: 'alex@example.com',
  replacement: '[EMAIL_01]',
  draft: '[EMAIL_01]',
  status: 'unselected',
  page: 1,
  rect: { x: 10, y: 20, width: 100, height: 12 },
};

const findingB: Finding = {
  id: 'f-2',
  category: 'Personal',
  type: 'Full name',
  value: 'Alex Morgan',
  replacement: '[PERSON_01]',
  draft: '[PERSON_01]',
  status: 'unselected',
  page: 2,
  rect: { x: 10, y: 40, width: 80, height: 12 },
};

describe('workflowReducer', () => {
  it('transitions from mode selection to session upload with an optional sample file', () => {
    const sample = new File(['%PDF-'], 'sample.pdf', { type: 'application/pdf' });
    const withMode = workflowReducer(initialState, { type: 'mode_changed', mode: 'redaction' });
    const withBusy = workflowReducer(withMode, { type: 'busy_started' });
    const created = workflowReducer(withBusy, {
      type: 'session_created',
      sessionId: 'sess-1',
      sessionToken: 'token-1',
      sample,
      fileUrl: 'blob:sample',
    });
    const settled = workflowReducer(created, { type: 'busy_finished' });

    expect(settled).toMatchObject({
      mode: 'redaction',
      sessionId: 'sess-1',
      sessionToken: 'token-1',
      step: 1,
      file: sample,
      fileUrl: 'blob:sample',
      sample: true,
      busy: false,
      error: '',
    });
  });

  it('resets review filters and query when selecting a new file and clears state on removal', () => {
    const dirtyState: WorkflowState = {
      ...initialState,
      step: 1,
      sessionId: 'sess-1',
      sessionToken: 'token-1',
      fileId: 'doc-1',
      findings: [findingA],
      selected: 'f-1',
      filter: 'unselected',
      query: 'alex',
      revision: 3,
      previewVersion: 2,
      error: 'Old error',
    };
    const nextFile = new File(['%PDF-'], 'upload.pdf', { type: 'application/pdf' });
    const selected = workflowReducer(dirtyState, {
      type: 'file_selected',
      file: nextFile,
      fileUrl: 'blob:upload',
      sample: false,
    });

    expect(selected).toMatchObject({
      file: nextFile,
      fileUrl: 'blob:upload',
      fileId: null,
      sample: false,
      findings: [],
      selected: null,
      filter: 'all',
      query: '',
      revision: 0,
      previewVersion: 0,
      error: '',
    });

    const removed = workflowReducer(selected, { type: 'file_removed' });
    expect(removed).toMatchObject({
      file: null,
      fileUrl: null,
      sessionId: 'sess-1',
      sessionToken: 'token-1',
      busy: false,
      error: '',
    });
  });

  it('merges rescanned findings, increments previewVersion, and updates drafts and saved reviews', () => {
    const firstResult: AnalysisResult = {
      jobId: 'job-1',
      status: 'completed',
      findings: [findingA, findingB],
      pageCount: 2,
      pageSizes: [
        { width: 595, height: 842 },
        { width: 595, height: 842 },
      ],
      warnings: ['Page 2 had low contrast.'],
      mode: 'anonymisation',
      revision: 1,
    };

    const analysed = workflowReducer(
      { ...initialState, step: 1, confirmed: true },
      { type: 'analysis_completed', result: firstResult },
    );
    expect(analysed.step).toBe(2);
    expect(analysed.confirmed).toBe(false);
    expect(analysed.previewVersion).toBe(1);
    expect(analysed.selected).toBe('f-1');

    const drafted = workflowReducer(analysed, { type: 'draft_updated', value: '[MASKED]' });
    expect(drafted.findings[0]?.draft).toBe('[MASKED]');
    expect(drafted.findings[1]?.draft).toBe('[PERSON_01]');

    const savedFindings: Finding[] = [
      { ...findingA, draft: '[MASKED]', replacement: '[MASKED]', status: 'selected' },
      findingB,
    ];
    const saved = workflowReducer(drafted, {
      type: 'review_saved',
      findings: savedFindings,
      revision: 2,
    });
    expect(saved.revision).toBe(2);
    expect(saved.busy).toBe(false);

    const rescanned = workflowReducer(saved, {
      type: 'analysis_completed',
      result: { ...firstResult, revision: 3 },
    });
    expect(rescanned.previewVersion).toBe(2);
    expect(rescanned.findings[0]).toEqual(savedFindings[0]);
  });

  it('handles step navigation, approval, return to mode, and workflow restart preserving mode', () => {
    const reviewedState: WorkflowState = {
      ...initialState,
      mode: 'redaction',
      step: 2,
      sessionId: 'sess-1',
      sessionToken: 'token-1',
      findings: [findingA],
      confirmed: true,
      error: 'Previous error',
    };

    const toApproval = workflowReducer(reviewedState, { type: 'proceeded_to_approval' });
    expect(toApproval).toMatchObject({ step: 3, confirmed: false, error: '' });

    const confirmed = workflowReducer(toApproval, {
      type: 'confirmation_changed',
      confirmed: true,
    });
    const approved = workflowReducer(confirmed, {
      type: 'export_approved',
      receiptId: 'rec-1',
      exportJobId: 'job-2',
    });
    expect(approved).toMatchObject({ approved: true, receiptId: 'rec-1', exportJobId: 'job-2' });

    const restarted = workflowReducer(approved, { type: 'workflow_restarted' });
    expect(restarted).toEqual({ ...initialState, mode: 'redaction' });

    const returnedToMode = workflowReducer(reviewedState, { type: 'returned_to_mode' });
    expect(returnedToMode).toMatchObject({
      mode: 'redaction',
      step: 0,
      sessionId: null,
      sessionToken: null,
      findings: [],
      error: '',
    });
  });
});
