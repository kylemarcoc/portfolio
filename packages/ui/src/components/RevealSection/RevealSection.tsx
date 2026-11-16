import { useCallback, useLayoutEffect, useRef, type ComponentPropsWithRef } from 'react';

export type RevealSectionProps = ComponentPropsWithRef<'section'>;

const observedSections = new Set<HTMLElement>();
let revealObserver: IntersectionObserver | undefined;

function observeSection(section: HTMLElement) {
  if (!revealObserver) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const target = entry.target as HTMLElement;
          target.dataset.revealState = 'visible';
          observer.unobserve(target);
          observedSections.delete(target);
        });

        if (observedSections.size === 0) {
          observer.disconnect();
          if (revealObserver === observer) revealObserver = undefined;
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -8% 0px' },
    );

    revealObserver = observer;
  }

  const observer = revealObserver;
  observedSections.add(section);
  observer.observe(section);

  return () => {
    observedSections.delete(section);
    observer.unobserve(section);
    delete section.dataset.revealState;

    if (observedSections.size === 0 && revealObserver === observer) {
      observer.disconnect();
      revealObserver = undefined;
    }
  };
}

export function RevealSection({ className = '', ref, ...props }: RevealSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const setSectionRef = useCallback(
    (section: HTMLElement | null) => {
      sectionRef.current = section;
      if (typeof ref === 'function') {
        const cleanup = ref(section);
        if (typeof cleanup === 'function') {
          return () => {
            sectionRef.current = null;
            cleanup();
          };
        }
      } else if (ref) {
        ref.current = section;
      }
    },
    [ref],
  );

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (
      !section ||
      !('IntersectionObserver' in window) ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      section.getBoundingClientRect().top <= window.innerHeight
    ) {
      return;
    }

    section.dataset.revealState = 'hidden';
    return observeSection(section);
  }, []);

  return (
    <section
      {...props}
      ref={setSectionRef}
      data-scroll-reveal
      className={`motion-reveal ${className}`.trim()}
    />
  );
}
