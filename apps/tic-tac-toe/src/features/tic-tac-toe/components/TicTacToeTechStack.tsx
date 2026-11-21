import { useTranslation } from 'react-i18next';

const TECH_STACK_KEYS = [
  'reactTypescript',
  'supabaseRealtime',
  'tailwindUi',
  'webAudio',
  'webCrypto',
  'routerI18n',
] as const;

/** Editorial summary of the technologies powering the online Tic Tac Toe page. */
export function TicTacToeTechStack() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="tic-tac-toe-tech-title"
      className="mt-12 border-t border-ui-border pt-8"
    >
      <div className="mb-5">
        <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ui-accent">
          <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-ui-accent" />
          {t('ticTacToe.techStack.eyebrow')}
        </p>
        <h2
          id="tic-tac-toe-tech-title"
          className="font-serif text-xl font-medium tracking-tight text-ui-text sm:text-2xl"
        >
          {t('ticTacToe.techStack.title')}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ui-text-muted">
          {t('ticTacToe.techStack.description')}
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TECH_STACK_KEYS.map((key) => (
          <li
            key={key}
            className="rounded-ui-md border border-ui-border bg-ui-surface-muted/70 p-4"
          >
            <h3 className="text-sm font-semibold text-ui-text">
              {t(`ticTacToe.techStack.items.${key}.name`)}
            </h3>
            <p className="mt-1 text-xs leading-5 text-ui-text-muted">
              {t(`ticTacToe.techStack.items.${key}.detail`)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
