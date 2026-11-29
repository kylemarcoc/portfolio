import { useEffect, useRef, useSyncExternalStore } from 'react';
import { ArrowUpRight, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, RevealSection } from '@portfolio/ui';
import { publicEnv } from '@/shared/config/env';
import { profile } from '@/shared/content/portfolio-data';
import { useScroll } from '@/shared/hooks/useScroll';

const DOCK_START_OFFSET_PX = 24;
const DOCK_DISTANCE_PX = 84;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

type HeroDockState = 'idle' | 'docking' | 'docked';

function subscribeToReducedMotion(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mediaQuery = window.matchMedia?.(REDUCED_MOTION_QUERY);
  if (!mediaQuery) return () => {};

  mediaQuery.addEventListener?.('change', onStoreChange);
  return () => {
    mediaQuery.removeEventListener?.('change', onStoreChange);
  };
}

function getPrefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.(REDUCED_MOTION_QUERY).matches);
}

function getHeroDockProgress(
  headerElement: HTMLElement | null,
  heroTitleElement: HTMLElement | null,
) {
  if (!headerElement || !heroTitleElement) return 0;
  const headerRect = headerElement.getBoundingClientRect();
  const heroRect = heroTitleElement.getBoundingClientRect();
  if (headerRect.height === 0 && heroRect.height === 0) return 0;

  const rawProgress = (headerRect.bottom + DOCK_START_OFFSET_PX - heroRect.top) / DOCK_DISTANCE_PX;
  return Math.min(1, Math.max(0, rawProgress));
}

function clearHeroDockStyles(heroText: HTMLSpanElement) {
  heroText.style.opacity = '';
  heroText.style.transform = '';
  heroText.style.filter = '';
  heroText.style.willChange = '';
  heroText.dataset.dockState = 'idle';
}

/** Hero introduction section with primary contact/resume actions, quick facts, and portrait. */
export function HeroSection({ newTabHintId }: { newTabHintId: string }) {
  const { t } = useTranslation();
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const heroTextRef = useRef<HTMLSpanElement>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const lastProgressRef = useRef(0);
  const lastDockStateRef = useRef<HeroDockState>('idle');
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getPrefersReducedMotion,
    () => false,
  );

  useEffect(() => {
    const heroText = heroTextRef.current;
    if (prefersReducedMotion && heroText) {
      clearHeroDockStyles(heroText);
      lastProgressRef.current = 0;
      lastDockStateRef.current = 'idle';
    }

    return () => {
      if (heroText) {
        clearHeroDockStyles(heroText);
      }
      lastProgressRef.current = 0;
      lastDockStateRef.current = 'idle';
    };
  }, [prefersReducedMotion]);

  useScroll(
    () => {
      const heroTitle = heroTitleRef.current;
      const heroText = heroTextRef.current;
      if (!heroTitle || !heroText) return;

      const header =
        headerRef.current && headerRef.current.isConnected
          ? headerRef.current
          : (headerRef.current = document.querySelector('header'));
      const rawProgress = getHeroDockProgress(header, heroTitle);
      const progress = Math.round(rawProgress * 1000) / 1000;

      if (progress === lastProgressRef.current) return;
      lastProgressRef.current = progress;

      if (progress <= 0) {
        clearHeroDockStyles(heroText);
        lastDockStateRef.current = 'idle';
        return;
      }

      const nextDockState: HeroDockState = progress >= 1 ? 'docked' : 'docking';
      heroText.style.opacity = (1 - progress).toFixed(3);
      heroText.style.transform = `translate3d(0, ${(-14 * progress).toFixed(2)}px, 0) scale(${(1 - 0.14 * progress).toFixed(4)})`;
      heroText.style.filter = `blur(${(progress * 2).toFixed(2)}px)`;
      heroText.style.willChange = nextDockState === 'docking' ? 'transform, opacity, filter' : '';

      if (lastDockStateRef.current !== nextDockState) {
        heroText.dataset.dockState = nextDockState;
        lastDockStateRef.current = nextDockState;
      }
    },
    { enabled: !prefersReducedMotion },
  );

  const quickFacts = [
    {
      label: t('home.facts.experienceLabel'),
      value: t('home.facts.experienceValue'),
    },
    {
      label: t('home.facts.currentLabel'),
      value: t('home.facts.currentValue'),
    },
    {
      label: t('home.facts.focusLabel'),
      value: t('home.facts.focusValue'),
    },
  ];

  return (
    <RevealSection aria-labelledby="hero-title" className="pb-16 pt-12 sm:pb-24 sm:pt-18 lg:pt-24">
      <div className="grid gap-10 lg:grid-cols-[1.35fr_0.65fr] lg:items-center lg:gap-16">
        <div>
          <p className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-ui-accent">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ui-accent" />
            {t('home.heroEyebrow')}{' '}
            <span aria-hidden="true" className="text-ui-text-muted">
              /
            </span>{' '}
            <span className="text-ui-text-muted">{t('home.since2017')}</span>
          </p>
          <h1
            ref={heroTitleRef}
            id="hero-title"
            aria-label={`${profile.firstName} ${profile.lastName}`}
            className="max-w-3xl font-sans text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-ui-text sm:text-6xl lg:text-[4.25rem] xl:text-[4.75rem]"
          >
            <span ref={heroTextRef} data-dock-state="idle" className="block origin-top-left">
              {profile.firstName}
              <br />
              {profile.lastName}
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed text-ui-text-muted sm:text-xl">
            {t('portfolio.profile.role')}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={`mailto:${profile.email}`}
              className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-ui-md border border-ui-action bg-ui-action px-5 text-sm font-medium text-ui-on-action! no-underline! transition-colors hover:border-ui-action-hover hover:bg-ui-action-hover hover:text-ui-on-action! focus-visible:outline-offset-4! motion-reduce:transition-none"
            >
              {t('home.contact')}
              <ArrowUpRight
                aria-hidden="true"
                focusable="false"
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
              />
            </Link>
            <Link
              href={`${publicEnv.BASE_URL}Kyle_Marco_Cabiling_Frontend_Engineer_Resume.pdf`}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={newTabHintId}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-ui-md border border-ui-border bg-ui-surface/80 px-5 text-sm font-medium text-ui-text! no-underline! transition-colors hover:border-ui-accent/50 hover:bg-ui-surface hover:text-ui-text! focus-visible:outline-offset-4! motion-reduce:transition-none"
            >
              <FileText aria-hidden="true" focusable="false" className="h-4 w-4 text-ui-accent" />
              {t('home.resumeLink')}
            </Link>
          </div>
        </div>
        <div className="hidden rounded-full border border-ui-border/80 bg-ui-surface/60 p-1.5 shadow-ui-card lg:block lg:justify-self-end">
          <picture className="block overflow-hidden rounded-full">
            <source
              media="(max-width: 1023px)"
              srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            />
            <img
              src={`${publicEnv.BASE_URL}images/profile.jpg`}
              alt={t('home.portraitAlt', { name: `${profile.firstName} ${profile.lastName}` })}
              width={768}
              height={512}
              decoding="async"
              className="h-60 w-60 rounded-full object-cover object-[50%_20%] transition-transform duration-500 ease-out hover:scale-[1.03] dark:brightness-[0.94] motion-reduce:transition-none motion-reduce:hover:scale-100 xl:h-64 xl:w-64"
            />
          </picture>
        </div>
      </div>

      <dl className="mt-14 grid gap-6 border-t border-ui-border/80 pt-6 sm:mt-16 sm:grid-cols-3 sm:gap-8 sm:text-center">
        {quickFacts.map((fact) => (
          <div key={fact.label}>
            <dt className="text-xs font-medium uppercase tracking-[0.14em] text-ui-text-muted">
              {fact.label}
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-ui-text">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </RevealSection>
  );
}
