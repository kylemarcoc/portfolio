import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from '@portfolio/ui';

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function ToastControls({ onCreated }: { onCreated?: (id: number) => void }) {
  const toast = useToast();

  return (
    <>
      <button
        onClick={() => {
          const id = toast.success('Saved successfully');
          onCreated?.(id);
        }}
      >
        Success
      </button>
      <button
        onClick={() => {
          const id = toast.error('Could not save');
          onCreated?.(id);
        }}
      >
        Error
      </button>
      <button
        onClick={() => {
          const id = toast.info('Update available');
          onCreated?.(id);
        }}
      >
        Info
      </button>
    </>
  );
}

describe('ToastProvider', () => {
  it('expires each message independently after its own display interval', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastControls />
      </ToastProvider>,
    );

    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Success' }));
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole('button', { name: 'Error' }));

    act(() => vi.advanceTimersByTime(1199));
    expect(screen.getByRole('status').textContent).toBe('Saved successfully');
    expect(screen.getByRole('alert').textContent).toBe('Could not save');

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('alert').textContent).toBe('Could not save');

    act(() => vi.advanceTimersByTime(999));
    expect(screen.getByRole('alert').textContent).toBe('Could not save');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps repeated messages separate when they are added at the same time', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastControls />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Success' }));
    fireEvent.click(screen.getByRole('button', { name: 'Success' }));

    expect(screen.getAllByRole('status').map((status) => status.textContent)).toEqual([
      'Saved successfully',
      'Saved successfully',
    ]);
    act(() => vi.advanceTimersByTime(2200));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('displays messages with appropriate live roles for each toast variant', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastControls />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Success' }));
    fireEvent.click(screen.getByRole('button', { name: 'Error' }));
    fireEvent.click(screen.getByRole('button', { name: 'Info' }));

    expect(screen.getAllByRole('status').map((status) => status.textContent)).toEqual([
      'Saved successfully',
      'Update available',
    ]);
    expect(screen.getByRole('alert').textContent).toBe('Could not save');
  });

  it('returns toast IDs for programmatic dismiss and supports manual dismiss button', () => {
    vi.useFakeTimers();
    let createdId = 0;
    function DismissableControls() {
      const toast = useToast();
      return (
        <>
          <ToastControls
            onCreated={(id) => {
              createdId = id;
            }}
          />
          <button onClick={() => toast.dismiss(createdId)}>Dismiss programmatic</button>
        </>
      );
    }

    render(
      <ToastProvider>
        <DismissableControls />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Success' }));
    expect(createdId).toBeGreaterThan(0);
    expect(screen.getByRole('status').textContent).toBe('Saved successfully');

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss programmatic' }));
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Info' }));
    expect(screen.getByRole('status').textContent).toBe('Update available');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('pauses expiration on hover or focus and portals to document.body', () => {
    vi.useFakeTimers();
    const { container } = render(
      <ToastProvider>
        <ToastControls />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Success' }));
    const status = screen.getByRole('status');
    expect(container.contains(status)).toBe(false);
    expect(document.body.contains(status)).toBe(true);

    const toastCard = status.parentElement;
    if (!toastCard) throw new Error('Expected toast status to have a parent card element.');
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.mouseEnter(toastCard);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole('status').textContent).toBe('Saved successfully');

    fireEvent.mouseLeave(toastCard);
    act(() => vi.advanceTimersByTime(1199));
    expect(screen.getByRole('status').textContent).toBe('Saved successfully');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('clears pending timers when ToastProvider unmounts', () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const { unmount } = render(
      <ToastProvider>
        <ToastControls />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Success' }));
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('throws when useToast is used outside its provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<ToastControls />)).toThrow('useToast must be used within a ToastProvider');
  });
});
