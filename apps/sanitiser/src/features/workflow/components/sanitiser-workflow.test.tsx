// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnalysisResult, Finding } from '../types';

const clientMocks = vi.hoisted(() => ({
  createServerSession: vi.fn(),
  uploadDocument: vi.fn(),
  deleteServerDocument: vi.fn(),
  startAnalysis: vi.fn(),
  waitForJob: vi.fn(),
  saveReview: vi.fn(),
  fetchPagePreview: vi.fn(),
  startApproval: vi.fn(),
  downloadExport: vi.fn(),
  deleteServerSession: vi.fn(),
}));

vi.mock('../client', () => ({
  SanitiserApiError: class SanitiserApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
    ) {
      super(message);
      this.name = 'SanitiserApiError';
    }
  },
  ...clientMocks,
}));

import { SanitiserWorkflowPage } from './sanitiser-workflow';

const sampleFindingsFixture: Finding[] = [
  {
    id: 'f-email',
    category: 'Contact',
    type: 'Email address',
    value: 'amelia.bennett@example.com',
    replacement: '[EMAIL_01]',
    draft: '[EMAIL_01]',
    status: 'unselected',
    page: 1,
    rect: { x: 50, y: 120, width: 180, height: 14 },
  },
];

const analysisFixture: AnalysisResult = {
  jobId: 'job-analysis-1',
  status: 'completed',
  findings: sampleFindingsFixture,
  pageCount: 1,
  pageSizes: [{ width: 595, height: 842 }],
  warnings: [],
  mode: 'anonymisation',
  revision: 1,
};

let urlCounter = 0;

beforeEach(() => {
  urlCounter = 0;
  vi.clearAllMocks();
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => `blob:workflow-${++urlCounter}`),
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 1;
  });

  clientMocks.createServerSession.mockResolvedValue({
    id: 'sess-123',
    token: 'secret-token-value-12345678901234567890',
    mode: 'anonymisation',
    expiresAt: Date.now() + 3_600_000,
  });
  clientMocks.uploadDocument.mockResolvedValue({
    documentId: 'doc-123',
    filename: 'Northbrook_Client_Engagement.pdf',
    size: 1024,
  });
  clientMocks.startAnalysis.mockResolvedValue({ jobId: 'job-analysis-1', status: 'queued' });
  clientMocks.waitForJob.mockResolvedValueOnce(analysisFixture);
  clientMocks.fetchPagePreview.mockResolvedValue(new Blob(['png'], { type: 'image/png' }));
  clientMocks.saveReview.mockResolvedValue({ revision: 2 });
  clientMocks.startApproval.mockResolvedValue({ jobId: 'job-export-1', status: 'queued' });
  clientMocks.deleteServerSession.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('SanitiserWorkflowPage', () => {
  it('walks through session creation, upload, finding edit/selection, approval, and session clear', async () => {
    render(<SanitiserWorkflowPage storageBaseUrl="https://storage.test/storage/v1/" />);

    fireEvent.click(screen.getByRole('button', { name: /Try with a sample PDF/i }));

    await screen.findByRole('heading', { name: /Let’s bring your PDF in\./i });
    expect(screen.getByText('Northbrook_Client_Engagement.pdf')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Upload & analyse/i }));

    await screen.findByRole('heading', { name: /Review findings/i });
    const previewImage = await screen.findByAltText('PDF page 1 of 1');
    expect(previewImage.getAttribute('src')).toBe('blob:workflow-2');

    // Edit anonymisation draft: unsaved edits block proceeding until saved or toggled.
    const replacementInput = screen.getByLabelText('Anonymisation value');
    fireEvent.change(replacementInput, { target: { value: '[REDACTED_EMAIL]' } });
    expect(
      (screen.getByRole('button', { name: /Proceed to approval/i }) as HTMLButtonElement).disabled,
    ).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    await waitFor(() => {
      expect(clientMocks.saveReview).toHaveBeenCalledWith(
        'sess-123',
        'secret-token-value-12345678901234567890',
        1,
        [
          expect.objectContaining({
            id: 'f-email',
            replacement: '[REDACTED_EMAIL]',
            draft: '[REDACTED_EMAIL]',
            status: 'selected',
          }),
        ],
      );
    });

    await waitFor(() => {
      expect(
        (screen.getByRole('button', { name: /Proceed to approval/i }) as HTMLButtonElement)
          .disabled,
      ).toBe(false);
    });
    fireEvent.click(screen.getByRole('button', { name: /Proceed to approval/i }));

    await screen.findByRole('heading', { name: /Ready for your approval\./i });
    fireEvent.click(screen.getByRole('checkbox'));

    clientMocks.waitForJob.mockResolvedValueOnce({
      jobId: 'job-export-1',
      status: 'completed',
      receiptId: 'receipt-999',
    });
    fireEvent.click(screen.getByRole('button', { name: /Approve and create PDF/i }));

    await screen.findByRole('heading', { name: /Your PDF is ready\./i });
    expect(screen.getByText('Receipt: receipt-999')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear session and files/i }));
    await screen.findByRole('heading', { name: /A little less sensitive\./i });
    expect(clientMocks.deleteServerSession).toHaveBeenCalledWith(
      'sess-123',
      'secret-token-value-12345678901234567890',
    );
  });
});
