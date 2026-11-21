import { useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Button, Dropdown, DropdownOption, Header, Text } from '@portfolio/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import { profile } from '@/shared/content/portfolio-data';
import { useScroll } from '@/shared/hooks/useScroll';
import { normalizeLanguage } from '@/shared/lib/language';
import { persistLanguage } from '../i18n';
import { useTheme } from '../providers/themeContext';

function shouldRevealHeaderBrand(
  headerElement: HTMLElement | null,
  heroTitleElement: HTMLElement | null,
) {
  if (!headerElement || !heroTitleElement) return true;
  const headerRect = headerElement.getBoundingClientRect();
  const heroRect = heroTitleElement.getBoundingClientRect();
  if (headerRect.height === 0 && heroRect.height === 0) return true;
  return heroRect.top <= headerRect.bottom;
}

export default function AppHeader() {
  const { t, i18n } = useTranslation();
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const heroTitleRef = useRef<HTMLElement | null>(null);
  const [isBrandRevealed, setIsBrandRevealed] = useState(true);

  useScroll(
    () => {
      const heroTitle =
        heroTitleRef.current && heroTitleRef.current.isConnected
          ? heroTitleRef.current
          : (heroTitleRef.current = document.getElementById('hero-title'));
      const nextRevealed = shouldRevealHeaderBrand(headerRef.current, heroTitle);
      setIsBrandRevealed((prev) => (prev === nextRevealed ? prev : nextRevealed));
    },
    { syncKey: pathname },
  );

  const scrollToTop = () => {
    if (typeof window === 'undefined') return;
    const shouldReduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  /* Reserved for primary navigation links when enabled (import NavLink from 'react-router-dom'):
  const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-9 items-center rounded-ui-sm px-2.5 py-1 text-xs font-medium no-underline! transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus sm:px-3 sm:text-sm ${
      isActive
        ? 'bg-ui-accent/15 text-ui-accent! font-semibold'
        : 'text-ui-text-muted! hover:bg-ui-surface-muted hover:text-ui-text!'
    }`;
  */

  return (
    <Header
      ref={headerRef}
      className={`sticky top-0 z-10 backdrop-blur-md transition-[background-color,border-color] duration-300 ease-out motion-reduce:transition-none ${
        isBrandRevealed
          ? 'border-ui-border/70! bg-ui-canvas/85!'
          : 'border-transparent! bg-ui-canvas/60!'
      }`}
      style={{ marginBlock: 0, paddingBlock: 0 }}
    >
      <PageContainer>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5 sm:py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-5">
            <RouterLink
              to="/"
              aria-label={t('navigation.homeLabel', {
                name: `${profile.firstName} ${profile.lastName}`,
              })}
              data-brand-state={isBrandRevealed ? 'visible' : 'hidden'}
              onClick={scrollToTop}
              className={`group inline-flex min-w-0 origin-left items-center gap-2.5 text-left text-sm font-semibold tracking-tight text-ui-text no-underline! transition-[opacity,transform,filter,color] duration-300 ease-out hover:text-ui-accent focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:scale-100 focus-visible:opacity-100 focus-visible:blur-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ui-focus motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:blur-none sm:text-base ${
                isBrandRevealed
                  ? 'translate-y-0 scale-100 opacity-100 blur-none'
                  : 'pointer-events-none translate-y-2 scale-95 opacity-0 blur-[2px]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full bg-ui-accent transition-transform duration-300 ease-out motion-reduce:transition-none motion-reduce:scale-100 ${
                  isBrandRevealed ? 'scale-100' : 'scale-0 group-focus-visible:scale-100'
                }`}
              />
              <span className="truncate">
                {profile.firstName} {profile.lastName}
              </span>
            </RouterLink>
            {/* <nav
              aria-label={t('navigation.primary')}
              className="flex items-center gap-1 sm:gap-1.5"
            >
              <NavLink to="/" end className={navLinkClassName}>
                {t('navigation.home')}
              </NavLink>
            </nav> */}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
            <Button
              variant="secondary"
              size="icon"
              aria-label={t(isDark ? 'navigation.switchToLight' : 'navigation.switchToDark')}
              aria-pressed={isDark}
              onClick={toggleTheme}
              className="h-9! w-9! rounded-ui-field! border-ui-border! bg-ui-surface/80! hover:border-ui-accent/50!"
            >
              {isDark ? (
                <Sun aria-hidden="true" focusable="false" className="h-4 w-4" />
              ) : (
                <Moon aria-hidden="true" focusable="false" className="h-4 w-4" />
              )}
            </Button>
            <Text as="label" htmlFor="language-select" className="sr-only">
              {t('navigation.language')}
            </Text>
            <Dropdown
              id="language-select"
              value={normalizeLanguage(i18n.resolvedLanguage ?? i18n.language)}
              onChange={(event) => {
                const nextLanguage = event.target.value;
                persistLanguage(nextLanguage);
                void i18n.changeLanguage(nextLanguage);
              }}
              className="h-9! w-auto! bg-ui-surface/80! px-2.5! py-0! text-xs! hover:border-ui-accent/50! sm:px-3!"
            >
              <DropdownOption value="en">English</DropdownOption>
              <DropdownOption value="fil">Filipino</DropdownOption>
            </Dropdown>
          </div>
        </div>
      </PageContainer>
    </Header>
  );
}
