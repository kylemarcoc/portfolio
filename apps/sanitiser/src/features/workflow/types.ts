export type SanitisationMode = 'anonymisation' | 'redaction';
export type FindingStatus = 'selected' | 'unselected' | 'excluded';
export type Finding = {
  id: string;
  category: string;
  type: string;
  value: string;
  replacement: string;
  draft: string;
  status: FindingStatus;
  page: number;
  rect: { x: number; y: number; width: number; height: number };
};

export type WorkflowState = {
  step: number;
  mode: SanitisationMode;
  sessionId: string | null;
  sessionToken: string | null;
  file: File | null;
  fileId: string | null;
  fileUrl: string | null;
  sample: boolean;
  findings: Finding[];
  revision: number;
  previewVersion: number;
  pageCount: number;
  pageSizes: Array<{ width: number; height: number }>;
  warnings: string[];
  selected: string | null;
  filter: 'all' | 'unselected';
  query: string;
  error: string;
  busy: boolean;
  confirmed: boolean;
  approved: boolean;
  receiptId: string | null;
  exportJobId: string | null;
};

export const initialState: WorkflowState = {
  step: 0,
  mode: 'anonymisation',
  sessionId: null,
  sessionToken: null,
  file: null,
  fileId: null,
  fileUrl: null,
  sample: false,
  findings: [],
  revision: 0,
  previewVersion: 0,
  pageCount: 0,
  pageSizes: [],
  warnings: [],
  selected: null,
  filter: 'all',
  query: '',
  error: '',
  busy: false,
  confirmed: false,
  approved: false,
  receiptId: null,
  exportJobId: null,
};

export const steps = ['Choose mode', 'Upload document', 'Review findings', 'Approval'];

export type Mode = SanitisationMode;
export type SessionRow = {
  id: string;
  token_hash: string;
  mode: Mode;
  created_at: number;
  expires_at: number;
  document_id: string | null;
  review_json: string;
  revision: number;
  approved_revision: number | null;
};

export type DocumentRow = {
  id: string;
  session_id: string;
  filename: string;
  size: number;
  source_path: string;
};

export type JobRow = {
  id: string;
  session_id: string;
  document_id: string;
  kind: 'analysis' | 'export';
  status: 'queued' | 'processing' | 'completed' | 'failed';
  input_json: string;
  result_json: string | null;
  error: string | null;
  created_at: number;
  updated_at: number;
};

export type ActionResult<T = unknown> =
  { ok: true; data: T } | { ok: false; error: string; status: number };

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export type CreatedSession = {
  id: string;
  token: string;
  mode: SanitisationMode;
  expiresAt: number;
};

export type AnalysisResult = {
  jobId: string;
  status: 'completed';
  findings: Finding[];
  pageCount: number;
  pageSizes: Array<{ width: number; height: number }>;
  warnings: string[];
  mode: SanitisationMode;
  revision: number;
};

export type JobResult = {
  jobId: string;
  status: JobStatus;
  error?: string | null;
  findings?: Finding[];
  pageCount?: number;
  pageSizes?: Array<{ width: number; height: number }>;
  warnings?: string[];
  mode?: SanitisationMode;
  revision?: number;
  receiptId?: string;
  downloadUrl?: string;
};
