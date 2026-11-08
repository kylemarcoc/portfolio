import type { SampleFinding } from '../../data/sampleFindings';

export type SanitisationMode = 'anonymisation' | 'redaction';
export type FindingStatus = 'selected' | 'unselected' | 'excluded';
export type Finding = SampleFinding & {
  replacement: string;
  draft: string;
  status: FindingStatus;
};

export type WorkflowState = {
  step: number;
  mode: SanitisationMode;
  sessionId: string | null;
  file: File | null;
  fileId: string | null;
  fileUrl: string | null;
  sample: boolean;
  findings: Finding[];
  selected: string | null;
  filter: 'all' | 'unselected';
  query: string;
  error: string;
  busy: boolean;
  zoom: number;
  nativeViewer: boolean;
  confirmed: boolean;
  approved: boolean;
  receiptId: string | null;
};

export const initialState: WorkflowState = {
  step: 0,
  mode: 'anonymisation',
  sessionId: null,
  file: null,
  fileId: null,
  fileUrl: null,
  sample: false,
  findings: [],
  selected: null,
  filter: 'all',
  query: '',
  error: '',
  busy: false,
  zoom: 100,
  nativeViewer: false,
  confirmed: false,
  approved: false,
  receiptId: null,
};

export const steps = ['Choose mode', 'Upload document', 'Review findings', 'Approval'];
