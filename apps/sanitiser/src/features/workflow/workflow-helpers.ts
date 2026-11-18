import type { Finding, FindingStatus, SanitisationMode, WorkflowState } from './types';

export type FindingsSummary = {
  selected: number;
  excluded: number;
  unselected: number;
  unsavedFindings: Finding[];
  filteredFindings: Finding[];
};

export const MAXIMUM_PDF_SIZE = 20 * 1024 * 1024;

/** Validates extension and byte size before reading a candidate PDF file header. */
export function validatePdfSelection(
  file: Pick<File, 'name' | 'size'>,
  maxBytes = MAXIMUM_PDF_SIZE,
): string | null {
  if (!/\.pdf$/i.test(file.name)) {
    return 'Please choose a PDF document (.pdf).';
  }
  if (file.size > maxBytes) {
    return 'This PDF is larger than 20 MB. Please choose a smaller document.';
  }
  return null;
}

/** Merges rescanned findings while preserving prior user edits/statuses for matching IDs. */
export function mergeRescannedFindings(
  previousFindings: readonly Finding[],
  incoming: readonly Finding[],
  selectedId: string | null,
): { findings: Finding[]; selected: string | null } {
  const previous = new Map(previousFindings.map((finding) => [finding.id, finding]));
  const findings = incoming.map((finding): Finding => {
    const existing = previous.get(finding.id);
    if (existing) return existing;
    return { ...finding, draft: finding.replacement, status: finding.status ?? 'unselected' };
  });
  const selected = findings.some((finding) => finding.id === selectedId)
    ? selectedId
    : (findings[0]?.id ?? null);
  return { findings, selected };
}

/** Validates and normalizes a finding's replacement draft before saving or toggling status. */
export function resolveFindingSave(
  finding: Finding | undefined,
  mode: SanitisationMode,
): { finding: Finding; error: '' } | { finding: null; error: string } {
  if (!finding) return { finding: null, error: '' };
  if (mode === 'redaction') {
    return {
      finding: { ...finding, replacement: '[REDACTED]', draft: '[REDACTED]' },
      error: '',
    };
  }
  const replacement = finding.draft.trim();
  if (!replacement) {
    return { finding: null, error: 'Enter a value before saving this finding.' };
  }
  return {
    finding: { ...finding, replacement, draft: replacement },
    error: '',
  };
}

/** Formats an output download filename by stripping a trailing `.pdf` suffix cleanly. */
export function buildSanitisedFilename(originalFilename: string, suffix: string): string {
  return `${originalFilename.replace(/\.pdf$/i, '')}${suffix}`;
}

/** Serializes the downloadable JSON review plan summarizing all detected findings. */
export function buildReviewPlanPayload(state: WorkflowState) {
  return {
    prototype: false,
    warning:
      'Automatic text matching can miss personal information. Review every page, including pages without selectable text, before sharing the downloaded document.',
    sessionId: state.sessionId,
    receiptId: state.receiptId,
    mode: state.mode,
    document: state.file?.name ?? null,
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
}

/** Aggregates finding status counts, unsaved items, and search/filter matches in one pass. */
export function summarizeFindings(
  findings: readonly Finding[],
  filter: 'all' | 'unselected' = 'all',
  query = '',
): FindingsSummary {
  let selected = 0;
  let excluded = 0;
  let unselected = 0;
  const unsavedFindings: Finding[] = [];
  const filteredFindings: Finding[] = [];
  const normalizedQuery = query.toLowerCase();

  for (const finding of findings) {
    if (finding.status === 'selected') selected += 1;
    else if (finding.status === 'excluded') excluded += 1;
    else unselected += 1;

    if (finding.draft !== finding.replacement) {
      unsavedFindings.push(finding);
    }

    if (
      (filter !== 'unselected' || finding.status === 'unselected') &&
      `${finding.value} ${finding.type}`.toLowerCase().includes(normalizedQuery)
    ) {
      filteredFindings.push(finding);
    }
  }

  return { selected, excluded, unselected, unsavedFindings, filteredFindings };
}

/** Formats the approval-step replacement label for a finding based on status and mode. */
export function formatFindingReplacementLabel(
  finding: Pick<Finding, 'status' | 'replacement'>,
  mode: SanitisationMode,
): string {
  if (finding.status === 'selected') {
    return mode === 'redaction' ? 'Black bar' : finding.replacement;
  }
  if (finding.status === 'excluded') {
    return 'Keep original';
  }
  return 'Unselected';
}

/** Formats a PDF byte count in human-readable KB or MB units. */
export function formatPdfByteSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Returns the live toast confirmation message for a finding status transition. */
export function getFindingStatusToastMessage(
  status: FindingStatus,
  mode: SanitisationMode,
): string {
  if (status === 'selected') {
    return mode === 'redaction'
      ? 'Finding selected. A black bar will cover it in the export.'
      : 'Finding selected. Its saved replacement will be applied to the export.';
  }
  if (status === 'excluded') {
    return 'Finding excluded. Its original value will be kept.';
  }
  return 'Finding unselected. The original value will remain in the export.';
}
