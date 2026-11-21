import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScroll, type ScrollCallback, type UseScrollOptions } from './useScroll';

function ScrollObserver({
  onScroll,
  options,
}: {
  onScroll: ScrollCallback;
  options?: UseScrollOptions;
}) {
  useScroll(onScroll, options);
  return null;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useScroll', () => {
  it('coalesces rapid scroll and resize events into one animation frame across shared subscribers', () => {
    const queuedFrames: FrameRequestCallback[] = [];
    const requestAnimationFrameSpy = vi.fn((callback: FrameRequestCallback) => {
      queuedFrames.push(callback);
      return queuedFrames.length;
    });
    const cancelAnimationFrameSpy = vi.fn();
    vi.stubGlobal('requestAnimationFrame', requestAnimationFrameSpy);
    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrameSpy);

    const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

    const firstCallback = vi.fn();
    const secondCallback = vi.fn();
    const { unmount } = render(
      <>
        <ScrollObserver onScroll={firstCallback} />
        <ScrollObserver onScroll={secondCallback} />
      </>,
    );

    expect(firstCallback).toHaveBeenCalledTimes(1);
    expect(secondCallback).toHaveBeenCalledTimes(1);
    expect(
      addEventListenerSpy.mock.calls.filter(([eventName]) => eventName === 'scroll'),
    ).toHaveLength(1);
    expect(
      addEventListenerSpy.mock.calls.filter(([eventName]) => eventName === 'resize'),
    ).toHaveLength(1);
    expect(addEventListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function), {
      passive: true,
    });
    expect(addEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function), {
      passive: true,
    });

    firstCallback.mockClear();
    secondCallback.mockClear();

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 120 });
    fireEvent.scroll(window);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 240 });
    fireEvent.scroll(window);
    fireEvent.resize(window);

    expect(requestAnimationFrameSpy).toHaveBeenCalledTimes(1);
    expect(firstCallback).not.toHaveBeenCalled();
    expect(secondCallback).not.toHaveBeenCalled();

    queuedFrames[0]?.(16);

    expect(firstCallback).toHaveBeenCalledExactlyOnceWith({ x: 0, y: 240 });
    expect(secondCallback).toHaveBeenCalledExactlyOnceWith({ x: 0, y: 240 });

    fireEvent.scroll(window);
    unmount();

    expect(cancelAnimationFrameSpy).toHaveBeenCalledWith(2);
    expect(
      removeEventListenerSpy.mock.calls.filter(([eventName]) => eventName === 'scroll'),
    ).toHaveLength(1);
    expect(
      removeEventListenerSpy.mock.calls.filter(([eventName]) => eventName === 'resize'),
    ).toHaveLength(1);
  });

  it('respects includeResize, immediate, enabled, and syncKey options', () => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    const onScroll = vi.fn();

    const { rerender } = render(
      <ScrollObserver
        onScroll={onScroll}
        options={{ includeResize: false, immediate: false, syncKey: '/a' }}
      />,
    );

    expect(onScroll).not.toHaveBeenCalled();
    expect(
      addEventListenerSpy.mock.calls.filter(([eventName]) => eventName === 'resize'),
    ).toHaveLength(0);

    fireEvent.resize(window);
    expect(onScroll).not.toHaveBeenCalled();

    fireEvent.scroll(window);
    expect(onScroll).toHaveBeenCalledTimes(1);

    rerender(
      <ScrollObserver
        onScroll={onScroll}
        options={{ includeResize: false, immediate: true, syncKey: '/b' }}
      />,
    );
    expect(onScroll).toHaveBeenCalledTimes(2);
    expect(
      addEventListenerSpy.mock.calls.filter(([eventName]) => eventName === 'scroll'),
    ).toHaveLength(1);

    rerender(
      <ScrollObserver
        onScroll={onScroll}
        options={{ enabled: false, includeResize: false, immediate: true, syncKey: '/c' }}
      />,
    );
    fireEvent.scroll(window);
    expect(onScroll).toHaveBeenCalledTimes(2);
  });
});
