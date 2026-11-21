import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Container, Dropdown, DropdownOption, Header, Link, Text } from '@portfolio/ui';
import { TicTacToeGame } from '@/features/tic-tac-toe';
import { normalizeLanguage } from '@/shared/lib/language';
import { persistLanguage } from './i18n';
import { useTheme } from './providers/themeContext';

const CONTAINER_CLASS = 'max-w-6xl! px-5! sm:px-8! lg:px-10!';
const PORTFOLIO_HOME_URL = '/portfolio/';

function readRoomCodeFromLocation(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return new URLSearchParams(window.location.search).get('room');
}

export default function App() {
  const { t, i18n } = useTranslation();
  const { isDark, toggleTheme } = useTheme();
  const [roomCode, setRoomCode] = useState<string | null>(readRoomCodeFromLocation);

  useEffect(() => {
    const handlePopState = () => {
      setRoomCode(readRoomCodeFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleRoomCodeChange = useCallback((nextRoomCode: string | null) => {
    setRoomCode(nextRoomCode);
    const url = new URL(window.location.href);
    if (nextRoomCode) {
      url.searchParams.set('room', nextRoomCode);
    } else {
      url.searchParams.delete('room');
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-ui-canvas text-ui-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-ui-md focus:bg-ui-action focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ui-on-action focus:outline-2 focus:outline-offset-2 focus:outline-ui-focus"
      >
        {t('navigation.skipToContent')}
      </a>

      <Header className="sticky top-0 z-10" style={{ marginBlock: 0, paddingBlock: 0 }}>
        <Container
          size="full"
          className={CONTAINER_CLASS}
          style={{ marginBlock: 0, paddingBlock: 0 }}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5 sm:py-4">
            <Link
              href={PORTFOLIO_HOME_URL}
              aria-label={t('navigation.backToPortfolioLabel')}
              className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold tracking-tight text-ui-text! no-underline! hover:text-ui-accent! hover:underline! focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ui-focus sm:text-base"
            >
              <ArrowLeft aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" />
              <span>{t('navigation.backToPortfolio')}</span>
            </Link>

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
        </Container>
      </Header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Container
          size="full"
          className={`${CONTAINER_CLASS} relative isolate`}
          style={{ marginBlock: 0, paddingBlock: 0 }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
          >
            <div className="motion-drift absolute -left-48 -top-52 h-[32rem] w-[32rem] rounded-full bg-ui-accent/15 blur-3xl" />
            <div className="motion-drift [animation-delay:-9s] absolute -right-52 top-[35%] h-[34rem] w-[34rem] rounded-full bg-ui-accent/10 blur-3xl" />
          </div>
          <TicTacToeGame initialRoomCode={roomCode} onRoomCodeChange={handleRoomCodeChange} />
        </Container>
      </main>
    </div>
  );
}
