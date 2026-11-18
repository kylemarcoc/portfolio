// @vitest-environment jsdom
import { createRef } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Finding } from '../types';
import { ReviewStep } from './review-step';

const findingsFixture: Finding[] = [
  {
    id: 'f-1',
    category: 'Contact',
    type: 'Email address',
    value: 'amelia@example.com',
    replacement: '[EMAIL_01]',
    draft: '[EMAIL_01]',
    status: 'unselected',
    page: 1,
    rect: { x: 20, y: 40, width: 140, height: 14 },
  },
  {
    id: 'f-2',
    category: 'Personal',
    type: 'Full name',
    value: 'Amelia Bennett',
    replacement: '[PERSON_01]',
    draft: '[PERSON_01]',
    status: 'selected',
    page: 2,
    rect: { x: 30, y: 80, width: 120, height: 14 },
  },
];

let objectUrlCounter = 0;

beforeEach(() => {
  objectUrlCounter = 0;
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => `blob:preview-${++objectUrlCounter}`),
    revokeObjectURL: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderReviewStep(overrides: Partial<Parameters<typeof ReviewStep>[0]> = {}) {
  const loadPagePreview = vi.fn(
    async (page: number) => new Blob([`page-${page}`], { type: 'image/png' }),
  );
  const props: Parameters<typeof ReviewStep>[0] = {
    sessionId: 'sess-1',
    mode: 'anonymisation',
    filename: 'engagement.pdf',
    fileUrl: 'blob:source-pdf',
    findings: findingsFixture,
    selectedId: 'f-1',
    filter: 'all',
    query: '',
    pageCount: 2,
    pageSizes: [
      { width: 595, height: 842 },
      { width: 595, height: 842 },
    ],
    warnings: [],
    previewVersion: 1,
    busy: false,
    error: '',
    hasUnsaved: false,
    fieldError: '',
    loadPagePreview,
    replacementRef: createRef<HTMLTextAreaElement>(),
    selectButtonRef: createRef<HTMLButtonElement>(),
    excludeButtonRef: createRef<HTMLButtonElement>(),
    documentScrollRef: createRef<HTMLDivElement>(),
    findingsListRef: createRef<HTMLDivElement>(),
    allFilterRef: createRef<HTMLButtonElement>(),
    unselectedFilterRef: createRef<HTMLButtonElement>(),
    onSearchChange: vi.fn(),
    onFilterChange: vi.fn(),
    onSelectFinding: vi.fn(),
    onDraftChange: vi.fn(),
    onSaveDraft: vi.fn(),
    onToggleSelection: vi.fn((event) => event.preventDefault()),
    onExclude: vi.fn(),
    onBack: vi.fn(),
    onRescan: vi.fn(),
    onProceed: vi.fn(),
    ...overrides,
  };

  return { ...render(<ReviewStep {...props} />), props };
}

describe('ReviewStep', () => {
  it('loads the active page preview and switches pages when selecting a finding on another page', async () => {
    const { props } = renderReviewStep();

    const firstPageImg = await screen.findByAltText('PDF page 1 of 2');
    expect(firstPageImg.getAttribute('src')).toBe('blob:preview-1');
    expect(props.loadPagePreview).toHaveBeenCalledWith(1, expect.any(AbortSignal));

    fireEvent.click(screen.getByRole('button', { name: /Full name.*Amelia Bennett/i }));

    expect(props.onSelectFinding).toHaveBeenCalledWith('f-2');
    const secondPageImg = await screen.findByAltText('PDF page 2 of 2');
    expect(secondPageImg.getAttribute('src')).toBe('blob:preview-2');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1');
  });

  it('surfaces preview fetch errors and expired session state safely', async () => {
    const failingLoader = vi.fn(async () => {
      throw new Error('Preview storage unavailable.');
    });
    const { rerender, props } = renderReviewStep({ loadPagePreview: failingLoader });

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Preview storage unavailable.');
    });

    rerender(<ReviewStep {...props} loadPagePreview={null} />);

    expect(screen.getByRole('alert').textContent).toBe(
      'This session has expired. Start a new session to continue.',
    );
    expect(screen.queryByRole('img')).toBeNull();
  });
});
