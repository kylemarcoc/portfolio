'use client';

import { useEffect, useState } from 'react';

export type PagePreviewState = {
  page: number;
  version: number;
  url: string | null;
  error: string;
  loading: boolean;
};

type UsePagePreviewOptions = {
  initialPage: number;
  pageCount: number;
  previewVersion: number;
  loadPagePreview: ((page: number, signal: AbortSignal) => Promise<Blob>) | null;
};

/** Clamps a requested page number within the available PDF page range. */
export function clampPreviewPage(page: number, pageCount: number): number {
  return Math.min(Math.max(1, page), Math.max(1, pageCount));
}

/** Derives the displayed URL, error, and loading state for the current preview request. */
export function resolvePagePreviewState(
  preview: PagePreviewState,
  effectivePage: number,
  previewVersion: number,
  hasSession: boolean,
) {
  const previewMatchesPage = preview.page === effectivePage && preview.version === previewVersion;

  return {
    previewUrl: hasSession && previewMatchesPage ? preview.url : null,
    previewError: hasSession
      ? previewMatchesPage
        ? preview.error
        : ''
      : 'This session has expired. Start a new session to continue.',
    previewLoading: hasSession && (!previewMatchesPage || preview.loading),
  };
}

/** Loads and caches the active PDF page preview blob URL with abort and cleanup handling. */
export function usePagePreview({
  initialPage,
  pageCount,
  previewVersion,
  loadPagePreview,
}: UsePagePreviewOptions) {
  const [previewPage, setPreviewPage] = useState(initialPage);
  const effectivePage = clampPreviewPage(previewPage, pageCount);
  const [preview, setPreview] = useState<PagePreviewState>({
    page: 0,
    version: -1,
    url: null,
    error: '',
    loading: true,
  });

  useEffect(() => {
    if (!loadPagePreview) return;

    const controller = new AbortController();
    let objectUrl: string | null = null;

    void loadPagePreview(effectivePage, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPreview({
          page: effectivePage,
          version: previewVersion,
          url: objectUrl,
          error: '',
          loading: false,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
          return;
        }
        setPreview({
          page: effectivePage,
          version: previewVersion,
          url: null,
          error: error instanceof Error ? error.message : 'This page preview could not be loaded.',
          loading: false,
        });
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [loadPagePreview, effectivePage, previewVersion]);

  const resolved = resolvePagePreviewState(
    preview,
    effectivePage,
    previewVersion,
    loadPagePreview !== null,
  );

  return {
    effectivePage,
    setPreviewPage,
    ...resolved,
  };
}
