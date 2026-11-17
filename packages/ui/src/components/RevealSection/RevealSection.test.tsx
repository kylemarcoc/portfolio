import { createRef } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RevealSection } from '@portfolio/ui';

type ObserverInstance = {
  callback: IntersectionObserverCallback;
  observed: Set<Element>;
  observe: ReturnType<typeof vi.fn>;
  unobserve: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
};

let observers: ObserverInstance[] = [];
const originalIntersectionObserver = window.IntersectionObserver;
const originalMatchMedia = window.matchMedia;

function mockMatchMedia(reducedMotion: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as typeof window.matchMedia;
}

function installIntersectionObserver() {
  observers = [];
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly scrollMargin = '0px';
    readonly thresholds = [0.08];
    observed = new Set<Element>();
    observe = vi.fn((target: Element) => {
      this.observed.add(target);
    });
    unobserve = vi.fn((target: Element) => {
      this.observed.delete(target);
    });
    disconnect = vi.fn(() => {
      this.observed.clear();
    });
    takeRecords = vi.fn(() => []);
    constructor(public callback: IntersectionObserverCallback) {
      observers.push(this);
    }
  }
  window.IntersectionObserver = MockIntersectionObserver;
}

beforeEach(() => {
  mockMatchMedia(false);
  installIntersectionObserver();
});

afterEach(() => {
  cleanup();
  window.IntersectionObserver = originalIntersectionObserver;
  window.matchMedia = originalMatchMedia;
  vi.restoreAllMocks();
});

describe('RevealSection', () => {
  it('observes below-the-fold sections, reveals on intersection, and cleans up on unmount', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, window.innerHeight + 100, 400, 200),
    );
    const ref = createRef<HTMLElement>();

    const { unmount } = render(
      <RevealSection ref={ref} aria-label="Experience" className="py-8">
        Content
      </RevealSection>,
    );

    const section = screen.getByRole('region', { name: 'Experience' });
    expect(ref.current).toBe(section);
    expect(section.hasAttribute('data-scroll-reveal')).toBe(true);
    expect(section.classList.contains('motion-reveal')).toBe(true);
    expect(section.classList.contains('py-8')).toBe(true);
    expect(section.dataset.revealState).toBe('hidden');
    expect(observers).toHaveLength(1);
    expect(observers[0]?.observe).toHaveBeenCalledWith(section);

    act(() => {
      observers[0]?.callback(
        [{ isIntersecting: true, target: section } as unknown as IntersectionObserverEntry],
        observers[0] as unknown as IntersectionObserver,
      );
    });

    expect(section.dataset.revealState).toBe('visible');
    expect(observers[0]?.unobserve).toHaveBeenCalledWith(section);
    expect(observers[0]?.disconnect).toHaveBeenCalledOnce();

    unmount();
    expect(section.dataset.revealState).toBeUndefined();
  });

  it('stays visible above the fold, under reduced motion, or without IntersectionObserver', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 100, 400, 200),
    );
    const { unmount } = render(<RevealSection aria-label="Above">Above</RevealSection>);
    expect(screen.getByRole('region', { name: 'Above' }).dataset.revealState).toBeUndefined();
    expect(observers).toHaveLength(0);
    unmount();

    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, window.innerHeight + 100, 400, 200),
    );
    mockMatchMedia(true);
    render(<RevealSection aria-label="Reduced">Reduced</RevealSection>);
    expect(screen.getByRole('region', { name: 'Reduced' }).dataset.revealState).toBeUndefined();
    expect(observers).toHaveLength(0);

    cleanup();
    mockMatchMedia(false);
    // @ts-expect-error Testing browsers without IntersectionObserver
    delete window.IntersectionObserver;
    render(<RevealSection aria-label="No IO">No IO</RevealSection>);
    expect(screen.getByRole('region', { name: 'No IO' }).dataset.revealState).toBeUndefined();
  });

  it('supports callback refs and runs ref cleanup on unmount', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 400, 200),
    );
    const refCleanup = vi.fn();
    const callbackRef = vi.fn(() => refCleanup);

    const { unmount } = render(
      <RevealSection ref={callbackRef} aria-label="Callback">
        Content
      </RevealSection>,
    );

    expect(callbackRef).toHaveBeenCalledOnce();
    unmount();
    expect(refCleanup).toHaveBeenCalledOnce();
  });
});
