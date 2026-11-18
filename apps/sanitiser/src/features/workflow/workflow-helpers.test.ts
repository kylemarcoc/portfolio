import { describe, expect, it } from 'vitest';
import { initialState, type Finding, type WorkflowState } from './types';
import {
  MAXIMUM_PDF_SIZE,
  buildReviewPlanPayload,
  buildSanitisedFilename,
  formatFindingReplacementLabel,
  formatPdfByteSize,
  getFindingStatusToastMessage,
  mergeRescannedFindings,
  resolveFindingSave,
  summarizeFindings,
  validatePdfSelection,
} from './workflow-helpers';

const baseFinding: Finding = {
  id: 'f-1',
  type: 'Email address',
  category: 'Contact details',
  value: 'alex@example.com',
  replacement: '[EMAIL]',
  draft: '[EMAIL]',
  status: 'unselected',
  page: 1,
  rect: { x: 10, y: 20, width: 100, height: 12 },
};

describe('workflow helpers', () => {
  it('validates PDF filename extension and byte size limits', () => {
    expect(validatePdfSelection({ name: 'report.pdf', size: 1024 })).toBeNull();
    expect(validatePdfSelection({ name: 'report.PDF', size: MAXIMUM_PDF_SIZE })).toBeNull();
    expect(validatePdfSelection({ name: 'notes.txt', size: 100 })).toBe(
      'Please choose a PDF document (.pdf).',
    );
    expect(validatePdfSelection({ name: 'large.pdf', size: MAXIMUM_PDF_SIZE + 1 })).toBe(
      'This PDF is larger than 20 MB. Please choose a smaller document.',
    );
  });

  it('retains prior user edits and selection across rescans', () => {
    const editedExisting: Finding = {
      ...baseFinding,
      replacement: '[CUSTOM]',
      draft: '[CUSTOM]',
      status: 'selected',
    };
    const incomingNew: Finding = {
      ...baseFinding,
      id: 'f-2',
      value: '0400 000 000',
      replacement: '[PHONE]',
      draft: '[PHONE]',
      page: 2,
    };

    const merged = mergeRescannedFindings([editedExisting], [baseFinding, incomingNew], 'f-1');
    expect(merged.findings[0]).toEqual(editedExisting);
    expect(merged.findings[1]?.status).toBe('unselected');
    expect(merged.selected).toBe('f-1');

    const fallback = mergeRescannedFindings([editedExisting], [incomingNew], 'f-1');
    expect(fallback.selected).toBe('f-2');
  });

  it('validates anonymisation replacements and enforces [REDACTED] for redaction', () => {
    expect(resolveFindingSave({ ...baseFinding, draft: '   ' }, 'anonymisation')).toEqual({
      finding: null,
      error: 'Enter a value before saving this finding.',
    });

    expect(
      resolveFindingSave({ ...baseFinding, draft: '  [PERSON_A]  ' }, 'anonymisation'),
    ).toEqual({
      finding: { ...baseFinding, replacement: '[PERSON_A]', draft: '[PERSON_A]' },
      error: '',
    });

    expect(resolveFindingSave({ ...baseFinding, draft: 'ignored' }, 'redaction')).toEqual({
      finding: { ...baseFinding, replacement: '[REDACTED]', draft: '[REDACTED]' },
      error: '',
    });
  });

  it('builds consistent output filenames and review plan payloads', () => {
    expect(buildSanitisedFilename('Client Brief.PDF', '.sanitised.pdf')).toBe(
      'Client Brief.sanitised.pdf',
    );
    expect(buildSanitisedFilename('document', '.review-plan.json')).toBe(
      'document.review-plan.json',
    );

    const state: WorkflowState = {
      ...initialState,
      sessionId: 'sess-1',
      receiptId: 'rec-1',
      mode: 'anonymisation',
      file: new File(['%PDF-'], 'brief.pdf', { type: 'application/pdf' }),
      findings: [
        { ...baseFinding, status: 'selected', replacement: '[EMAIL_1]' },
        { ...baseFinding, id: 'f-2', status: 'excluded', page: 3 },
      ],
    };

    const payload = buildReviewPlanPayload(state);
    expect(payload.document).toBe('brief.pdf');
    expect(payload.findings).toEqual([
      {
        id: 'f-1',
        type: 'Email address',
        original: 'alex@example.com',
        replacement: '[EMAIL_1]',
        included: true,
        reviewed: true,
        status: 'selected',
        location: { page: 1 },
      },
      {
        id: 'f-2',
        type: 'Email address',
        original: 'alex@example.com',
        replacement: '[EMAIL]',
        included: false,
        reviewed: true,
        status: 'excluded',
        location: { page: 3 },
      },
    ]);
  });

  it('summarizes counts, unsaved findings, and filtered results in one pass', () => {
    const findings: Finding[] = [
      { ...baseFinding, id: 'f-1', status: 'selected', draft: '[CUSTOM]' },
      {
        ...baseFinding,
        id: 'f-2',
        type: 'Phone number',
        value: '+44 7700 900 123',
        status: 'excluded',
      },
      {
        ...baseFinding,
        id: 'f-3',
        type: 'Full name',
        value: 'Amelia Bennett',
        status: 'unselected',
      },
    ];

    expect(summarizeFindings(findings)).toEqual({
      selected: 1,
      excluded: 1,
      unselected: 1,
      unsavedFindings: [findings[0]],
      filteredFindings: findings,
    });
    expect(summarizeFindings(findings, 'unselected', 'amelia').filteredFindings).toEqual([
      findings[2],
    ]);
  });

  it('formats finding approval labels, PDF sizes, and status toast messages', () => {
    expect(
      formatFindingReplacementLabel(
        { status: 'selected', replacement: '[EMAIL]' },
        'anonymisation',
      ),
    ).toBe('[EMAIL]');
    expect(
      formatFindingReplacementLabel({ status: 'selected', replacement: '[EMAIL]' }, 'redaction'),
    ).toBe('Black bar');
    expect(
      formatFindingReplacementLabel(
        { status: 'excluded', replacement: '[EMAIL]' },
        'anonymisation',
      ),
    ).toBe('Keep original');
    expect(
      formatFindingReplacementLabel(
        { status: 'unselected', replacement: '[EMAIL]' },
        'anonymisation',
      ),
    ).toBe('Unselected');

    expect(formatPdfByteSize(512)).toBe('1 KB');
    expect(formatPdfByteSize(2 * 1024 * 1024)).toBe('2.0 MB');

    expect(getFindingStatusToastMessage('selected', 'redaction')).toBe(
      'Finding selected. A black bar will cover it in the export.',
    );
    expect(getFindingStatusToastMessage('selected', 'anonymisation')).toBe(
      'Finding selected. Its saved replacement will be applied to the export.',
    );
    expect(getFindingStatusToastMessage('excluded', 'anonymisation')).toBe(
      'Finding excluded. Its original value will be kept.',
    );
    expect(getFindingStatusToastMessage('unselected', 'anonymisation')).toBe(
      'Finding unselected. The original value will remain in the export.',
    );
  });
});
