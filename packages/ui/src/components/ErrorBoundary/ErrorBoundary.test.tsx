import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@portfolio/ui';

let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  consoleErrorSpy.mockRestore();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ErrorBoundary', () => {
  it('renders a sanitized fallback without leaking error details and recovers on manual reset', () => {
    let shouldThrow = true;

    function ProblemChild() {
      if (shouldThrow) {
        throw new Error('Database token leak at https://internal.local/stack');
      }
      return <p>Healthy view</p>;
    }

    const onReset = vi.fn(() => {
      shouldThrow = false;
    });

    render(
      <ErrorBoundary
        onReset={onReset}
        fallback={({ resetErrorBoundary }) => (
          <div role="alert">
            <p>Something went wrong</p>
            <button type="button" onClick={resetErrorBoundary}>
              Retry
            </button>
          </div>
        )}
      >
        <ProblemChild />
      </ErrorBoundary>,
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Something went wrong');
    expect(alert.textContent).not.toContain('internal.local');

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy view')).toBeTruthy();
  });

  it('compares resetKeys element-wise so inline arrays reset only when key values change', () => {
    let shouldThrow = true;

    function ProblemChild() {
      if (shouldThrow) {
        throw new Error('Render crash');
      }
      return <p>Recovered after navigation</p>;
    }

    function Harness({ pathname, tick }: { pathname: string; tick: number }) {
      return (
        <div data-tick={tick}>
          <ErrorBoundary
            resetKeys={[pathname]}
            fallback={() => <div role="alert">Fallback active</div>}
          >
            <ProblemChild />
          </ErrorBoundary>
        </div>
      );
    }

    const { rerender } = render(<Harness pathname="/portfolio/broken" tick={1} />);
    expect(screen.getByRole('alert')).toBeTruthy();

    shouldThrow = false;
    rerender(<Harness pathname="/portfolio/broken" tick={2} />);
    expect(screen.getByRole('alert')).toBeTruthy();

    rerender(<Harness pathname="/portfolio/" tick={3} />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Recovered after navigation')).toBeTruthy();
  });

  it('reloads at most once per pathname when a stale dynamic-import chunk fails to load', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { pathname: '/portfolio/', reload });

    function StaleChunkChild(): never {
      throw new TypeError(
        'Failed to fetch dynamically imported module: /portfolio/assets/chunk.js',
      );
    }

    const { unmount } = render(
      <ErrorBoundary
        chunkReloadKeyPrefix="portfolio-chunk-reload:"
        fallback={() => <div role="alert">Chunk fallback</div>}
      >
        <StaleChunkChild />
      </ErrorBoundary>,
    );

    expect(reload).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem('portfolio-chunk-reload:/portfolio/')).toBe('1');
    unmount();

    render(
      <ErrorBoundary
        chunkReloadKeyPrefix="portfolio-chunk-reload:"
        fallback={() => <div role="alert">Chunk fallback</div>}
      >
        <StaleChunkChild />
      </ErrorBoundary>,
    );

    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert').textContent).toBe('Chunk fallback');
  });
});
