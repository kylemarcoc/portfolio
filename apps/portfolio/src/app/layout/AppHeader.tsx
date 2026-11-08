import { Button, Container, Dropdown, Header, Text } from '@portfolio/ui';
import { Moon, Sun } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { profile } from '../../routes/portfolioData';
import { useTheme } from '../providers/themeContext';

export default function AppHeader() {
  const { t, i18n } = useTranslation();
  const { isDark, toggleTheme } = useTheme();

  const scrollToTop = () => {
    if (typeof window === 'undefined') return;
    const shouldReduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <Header className="sticky top-0 z-10 mb-0! py-0!">
      <Container size="full" className="my-0! max-w-6xl! px-5! py-0! sm:px-8! lg:px-10!">
        <div className="flex items-center justify-between gap-3 py-4 sm:gap-5">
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
              value={i18n.resolvedLanguage?.startsWith('fil') ? 'fil' : 'en'}
              onChange={(event) => void i18n.changeLanguage(event.target.value)}
              className="w-auto! max-w-[4.5rem] px-1 py-1 text-xs sm:max-w-none"
            >
              <option value="en">English</option>
              <option value="fil">Filipino</option>
            </Dropdown>
          </div>
        </div>
      </Container>
    </Header>
  );
}
