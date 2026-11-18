import { describe, expect, it } from 'vitest';
import {
  clampPreviewPage,
  resolvePagePreviewState,
  type PagePreviewState,
} from './use-page-preview';

describe('page preview state helpers', () => {
  it('clamps preview page numbers to the valid document page range', () => {
    expect(clampPreviewPage(0, 5)).toBe(1);
    expect(clampPreviewPage(3, 5)).toBe(3);
    expect(clampPreviewPage(9, 5)).toBe(5);
    expect(clampPreviewPage(2, 0)).toBe(1);
  });

  it('derives loading, matched, stale, error, and expired-session states accurately', () => {
    const loadedPageOne: PagePreviewState = {
      page: 1,
      version: 2,
      url: 'blob:page-1',
      error: '',
      loading: false,
    };

    expect(resolvePagePreviewState(loadedPageOne, 1, 2, true)).toEqual({
      previewUrl: 'blob:page-1',
      previewError: '',
      previewLoading: false,
    });

    // Moving to page 2 or a new rescan version clears stale blob/error and enters loading.
    expect(resolvePagePreviewState(loadedPageOne, 2, 2, true)).toEqual({
      previewUrl: null,
      previewError: '',
      previewLoading: true,
    });
    expect(resolvePagePreviewState(loadedPageOne, 1, 3, true)).toEqual({
      previewUrl: null,
      previewError: '',
      previewLoading: true,
    });

    // An error on the current page and version surfaces immediately.
    const failedPageTwo: PagePreviewState = {
      page: 2,
      version: 3,
      url: null,
      error: 'Preview unavailable.',
      loading: false,
    };
    expect(resolvePagePreviewState(failedPageTwo, 2, 3, true)).toEqual({
      previewUrl: null,
      previewError: 'Preview unavailable.',
      previewLoading: false,
    });

    // Missing session hides any stale preview URL and surfaces the session expiry message.
    expect(resolvePagePreviewState(loadedPageOne, 1, 2, false)).toEqual({
      previewUrl: null,
      previewError: 'This session has expired. Start a new session to continue.',
      previewLoading: false,
    });
  });
});
