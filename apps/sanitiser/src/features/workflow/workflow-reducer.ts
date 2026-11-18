import {
  initialState,
  type AnalysisResult,
  type Finding,
  type SanitisationMode,
  type WorkflowState,
} from './types';
import { mergeRescannedFindings } from './workflow-helpers';

export type WorkflowAction =
  | { type: 'mode_changed'; mode: SanitisationMode }
  | { type: 'error_set'; error: string }
  | { type: 'busy_started' }
  | { type: 'busy_finished' }
  | { type: 'busy_failed'; error: string }
  | {
      type: 'session_created';
      sessionId: string;
      sessionToken: string;
      sample: File | null;
      fileUrl: string | null;
    }
  | { type: 'file_selected'; file: File; fileUrl: string; sample: boolean }
  | { type: 'file_removed' }
  | { type: 'file_uploaded'; fileId: string }
  | { type: 'analysis_completed'; result: AnalysisResult }
  | { type: 'search_changed'; query: string }
  | { type: 'filter_changed'; filter: 'all' | 'unselected' }
  | { type: 'finding_selected'; id: string }
  | { type: 'draft_updated'; value: string }
  | { type: 'review_saved'; findings: Finding[]; revision: number }
  | { type: 'returned_to_mode' }
  | { type: 'returned_to_upload' }
  | { type: 'returned_to_review' }
  | { type: 'proceeded_to_approval' }
  | { type: 'confirmation_changed'; confirmed: boolean }
  | { type: 'export_approved'; receiptId: string; exportJobId: string }
  | { type: 'workflow_restarted' };

const clearedFileState = {
  file: null,
  fileUrl: null,
  fileId: null,
  sample: false,
  findings: [] as Finding[],
  revision: 0,
  previewVersion: 0,
  pageCount: 0,
  pageSizes: [] as Array<{ width: number; height: number }>,
  warnings: [] as string[],
  selected: null,
  confirmed: false,
  approved: false,
  receiptId: null,
  exportJobId: null,
};

/** Pure state transition reducer for the multi-step sanitiser workflow. */
export function workflowReducer(state: WorkflowState, action: WorkflowAction): WorkflowState {
  switch (action.type) {
    case 'mode_changed':
      return { ...state, mode: action.mode };

    case 'error_set':
      return { ...state, error: action.error };

    case 'busy_started':
      return { ...state, busy: true, error: '' };

    case 'busy_finished':
      return { ...state, busy: false };

    case 'busy_failed':
      return { ...state, busy: false, error: action.error };

    case 'session_created':
      return {
        ...state,
        sessionId: action.sessionId,
        sessionToken: action.sessionToken,
        step: 1,
        file: action.sample,
        fileUrl: action.fileUrl,
        sample: Boolean(action.sample),
        fileId: null,
        revision: 0,
        previewVersion: 0,
        pageCount: 0,
        pageSizes: [],
        warnings: [],
        error: '',
      };

    case 'file_selected':
      return {
        ...state,
        file: action.file,
        fileUrl: action.fileUrl,
        fileId: null,
        sample: action.sample,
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
      };

    case 'file_removed':
      return {
        ...state,
        ...clearedFileState,
        busy: false,
        error: '',
      };

    case 'file_uploaded':
      return { ...state, fileId: action.fileId };

    case 'analysis_completed': {
      const merged = mergeRescannedFindings(state.findings, action.result.findings, state.selected);
      return {
        ...state,
        ...merged,
        step: 2,
        confirmed: false,
        revision: action.result.revision,
        previewVersion: state.previewVersion + 1,
        pageCount: action.result.pageCount,
        pageSizes: action.result.pageSizes,
        warnings: action.result.warnings,
      };
    }

    case 'search_changed':
      return { ...state, query: action.query };

    case 'filter_changed':
      return { ...state, filter: action.filter };

    case 'finding_selected':
      return { ...state, selected: action.id };

    case 'draft_updated':
      return {
        ...state,
        findings: state.findings.map((finding) =>
          finding.id === state.selected ? { ...finding, draft: action.value } : finding,
        ),
      };

    case 'review_saved':
      return {
        ...state,
        findings: action.findings,
        revision: action.revision,
        confirmed: false,
        busy: false,
      };

    case 'returned_to_mode':
      return {
        ...state,
        ...clearedFileState,
        busy: false,
        step: 0,
        sessionId: null,
        sessionToken: null,
        error: '',
      };

    case 'returned_to_upload':
      return { ...state, step: 1, error: '' };

    case 'returned_to_review':
      return { ...state, step: 2, confirmed: false, error: '' };

    case 'proceeded_to_approval':
      return { ...state, step: 3, confirmed: false, error: '' };

    case 'confirmation_changed':
      return { ...state, confirmed: action.confirmed };

    case 'export_approved':
      return {
        ...state,
        receiptId: action.receiptId,
        exportJobId: action.exportJobId,
        approved: true,
      };

    case 'workflow_restarted':
      return { ...initialState, mode: state.mode };
  }
}
