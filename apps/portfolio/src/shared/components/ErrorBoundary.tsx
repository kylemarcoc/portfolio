import { Component, type ReactNode } from 'react';
import { readSessionStorageItem, writeSessionStorageItem } from '@/shared/lib/storage';

export type ErrorBoundaryFallbackProps = {
  resetErrorBoundary: () => void;
};

export type ErrorBoundaryProps = {
  children: ReactNode;
  fallback: (props: ErrorBoundaryFallbackProps) => ReactNode;
  resetKeys?: readonly unknown[];
  onReset?: () => void;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

const CHUNK_RELOAD_STORAGE_PREFIX = 'portfolio-chunk-reload:';
const DYNAMIC_IMPORT_ERROR_PATTERNS = [
  'ChunkLoadError',
  'Failed to fetch dynamically imported module',
  'Importing a module script failed',
  'Unable to preload CSS',
];

function areResetKeysEqual(
  prevKeys: readonly unknown[] = [],
  nextKeys: readonly unknown[] = [],
): boolean {
  if (prevKeys.length !== nextKeys.length) {
    return false;
  }

  for (let index = 0; index < prevKeys.length; index += 1) {
    if (!Object.is(prevKeys[index], nextKeys[index])) {
      return false;
    }
  }

  return true;
}

function isDynamicImportError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const details = `${error.name} ${error.message}`;
  return DYNAMIC_IMPORT_ERROR_PATTERNS.some((pattern) => details.includes(pattern));
}

function tryReloadForStaleChunk(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const reloadKey = `${CHUNK_RELOAD_STORAGE_PREFIX}${window.location.pathname}`;
  if (readSessionStorageItem(reloadKey) === '1') {
    return false;
  }

  writeSessionStorageItem(reloadKey, '1');
  if (readSessionStorageItem(reloadKey) !== '1') {
    return false;
  }

  try {
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/**
 * Shared React Error Boundary supporting element-wise `resetKeys` recovery and a single guarded
 * reload on stale dynamic-import chunk errors.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: unknown): void {
    if (isDynamicImportError(error)) {
      tryReloadForStaleChunk();
    }
  }

  resetErrorBoundary = (): void => {
    this.props.onReset?.();
    this.setState({ hasError: false });
  };

  override componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && !areResetKeysEqual(prevProps.resetKeys, this.props.resetKeys)) {
      this.resetErrorBoundary();
    }
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback({ resetErrorBoundary: this.resetErrorBoundary });
    }

    return this.props.children;
  }
}
