import { useEffect, useLayoutEffect, useRef } from 'react';

export type ScrollPosition = {
  x: number;
  y: number;
};

export type ScrollCallback = (position: ScrollPosition) => void;

export type UseScrollOptions = {
  /** Whether the scroll subscription is active. Defaults to `true`. */
  enabled?: boolean;
  /** Invoke the callback when the viewport resizes as well as on scroll. Defaults to `true`. */
  includeResize?: boolean;
  /** Invoke the callback immediately when enabled or when `syncKey` changes. Defaults to `true`. */
  immediate?: boolean;
  /** Value whose change triggers an immediate re-sync without re-attaching window listeners. */
  syncKey?: unknown;
};

type ScrollSubscription = {
  callback: ScrollCallback;
  includeResize: boolean;
};

const subscriptions = new Set<ScrollSubscription>();

let isScrollListenerAttached = false;
let isResizeListenerAttached = false;
let isFrameScheduled = false;
let frameId: number | null = null;
let pendingScroll = false;
let pendingResize = false;

function getScrollPosition(): ScrollPosition {
  if (typeof window === 'undefined') {
    return { x: 0, y: 0 };
  }
  return { x: window.scrollX, y: window.scrollY };
}

function flushSubscribers() {
  const hadScroll = pendingScroll;
  const hadResize = pendingResize;
  pendingScroll = false;
  pendingResize = false;
  isFrameScheduled = false;
  frameId = null;

  if (!hadScroll && !hadResize) return;

  const position = getScrollPosition();
  for (const subscription of Array.from(subscriptions)) {
    if (!subscriptions.has(subscription)) continue;
    if (hadScroll || (hadResize && subscription.includeResize)) {
      subscription.callback(position);
    }
  }
}

function scheduleFlush() {
  if (isFrameScheduled) return;

  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    flushSubscribers();
    return;
  }

  isFrameScheduled = true;
  frameId = window.requestAnimationFrame(flushSubscribers);
}

function handleWindowScroll() {
  pendingScroll = true;
  scheduleFlush();
}

function handleWindowResize() {
  pendingResize = true;
  scheduleFlush();
}

function syncWindowListeners() {
  if (typeof window === 'undefined') return;

  const needsScroll = subscriptions.size > 0;
  let needsResize = false;
  for (const subscription of subscriptions) {
    if (subscription.includeResize) {
      needsResize = true;
      break;
    }
  }

  if (needsScroll && !isScrollListenerAttached) {
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    isScrollListenerAttached = true;
  } else if (!needsScroll && isScrollListenerAttached) {
    window.removeEventListener('scroll', handleWindowScroll);
    isScrollListenerAttached = false;
  }

  if (needsResize && !isResizeListenerAttached) {
    window.addEventListener('resize', handleWindowResize, { passive: true });
    isResizeListenerAttached = true;
  } else if (!needsResize && isResizeListenerAttached) {
    window.removeEventListener('resize', handleWindowResize);
    isResizeListenerAttached = false;
  }

  if (!needsScroll && !needsResize) {
    if (isFrameScheduled && frameId !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(frameId);
    }
    isFrameScheduled = false;
    frameId = null;
    pendingScroll = false;
    pendingResize = false;
  }
}

/**
 * Subscribes to window scroll (and optional resize) updates through a single shared passive
 * listener and `requestAnimationFrame` scheduler, avoiding per-component listeners and scroll-tick
 * React re-renders.
 */
export function useScroll(onScroll: ScrollCallback, options: UseScrollOptions = {}) {
  const { enabled = true, includeResize = true, immediate = true, syncKey } = options;
  const onScrollRef = useRef<ScrollCallback>(onScroll);

  useLayoutEffect(() => {
    onScrollRef.current = onScroll;
  });

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const subscription: ScrollSubscription = {
      callback: (position) => {
        onScrollRef.current(position);
      },
      includeResize,
    };

    subscriptions.add(subscription);
    syncWindowListeners();

    return () => {
      subscriptions.delete(subscription);
      syncWindowListeners();
    };
  }, [enabled, includeResize]);

  useEffect(() => {
    if (!enabled || !immediate || typeof window === 'undefined') return;
    onScrollRef.current(getScrollPosition());
  }, [enabled, immediate, syncKey]);
}
