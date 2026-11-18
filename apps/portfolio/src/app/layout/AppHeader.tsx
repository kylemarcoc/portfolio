import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';
import { Button, Dropdown, DropdownOption, Header, Text } from '@portfolio/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import { profile } from '@/shared/content/portfolio-data';
import { normalizeLanguage } from '@/shared/lib/language';
import { persistLanguage } from '../i18n';
import { useTheme } from '../providers/themeContext';

export default function AppHeader() {
  const { t, i18n } = useTranslation();
  const { isDark, toggleTheme } = useTheme();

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
    <Header className="sticky top-0 z-10" style={{ marginBlock: 0, paddingBlock: 0 }}>
      <PageContainer>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5 sm:py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-5">
            <RouterLink
              to="/"
              aria-label={t('navigation.homeLabel', {
                name: `${profile.firstName} ${profile.lastName}`,
              })}
              onClick={scrollToTop}
              className="min-w-0 text-left text-sm font-semibold tracking-tight text-ui-text no-underline! hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ui-focus sm:text-base"
            >
              {profile.firstName} {profile.lastName}
            </RouterLink>
            {/* <nav
              aria-label={t('navigation.primary')}
              className="flex items-center gap-1 sm:gap-1.5"
            >
              <NavLink to="/" end className={navLinkClassName}>
                {t('navigation.home')}
              </NavLink>
              <NavLink to="/tic-tac-toe" className={navLinkClassName}>
                {t('navigation.ticTacToe')}
              </NavLink>
            </nav> */}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <Button
              variant="secondary"
              size="icon"
              aria-label={t(isDark ? 'navigation.switchToLight' : 'navigation.switchToDark')}
              aria-pressed={isDark}
              onClick={toggleTheme}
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
              value={normalizeLanguage(i18n.resolvedLanguage)}
              onChange={(event) => {
                const nextLanguage = event.target.value;
                persistLanguage(nextLanguage);
                void i18n.changeLanguage(nextLanguage);
              }}
              className="w-auto! px-2 py-1 text-xs sm:px-2.5"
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
