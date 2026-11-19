import { ArrowUpRight, FileText, Gamepad2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, RevealSection } from '@portfolio/ui';
import { LinkButton } from '@portfolio/ui/router';
import { profile } from '@/shared/content/portfolio-data';

/** Hero introduction section with primary contact/resume actions and portrait. */
export function HeroSection({ newTabHintId }: { newTabHintId: string }) {
  const { t } = useTranslation();

  return (
    <RevealSection
      aria-labelledby="hero-title"
      className="grid gap-12 pb-20 pt-16 sm:pb-28 sm:pt-24 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:gap-20 lg:pt-32"
    >
      <div>
        <p className="mb-8 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent">
          <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-ui-accent" />
          {t('home.heroEyebrow')} <span aria-hidden="true">/</span> {t('home.since2017')}
        </p>
        <h1
          id="hero-title"
          aria-label={`${profile.firstName} ${profile.lastName}`}
          className="max-w-4xl font-serif text-5xl font-medium leading-[0.98] tracking-[-0.045em] text-ui-text sm:text-7xl lg:text-[6rem] xl:text-[7rem]"
        >
          {profile.firstName}
          <br />
          {profile.lastName}
        </h1>
        <div className="mt-8 max-w-2xl border-l-2 border-ui-accent pl-5 sm:pl-6">
          <p className="text-2xl font-semibold text-ui-text">{t('portfolio.profile.role')}</p>
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link
            href={`mailto:${profile.email}`}
            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-ui-md bg-ui-action px-5 text-sm font-medium text-ui-on-action! no-underline! hover:bg-ui-action-hover hover:text-ui-on-action! focus-visible:outline-offset-4!"
          >
            {t('home.contact')}
            <ArrowUpRight aria-hidden="true" focusable="false" className="h-4 w-4" />
          </Link>
          <Link
            href={`${import.meta.env.BASE_URL}Kyle_Marco_Cabiling_Frontend_Engineer_Resume.pdf`}
            target="_blank"
            rel="noreferrer"
            aria-describedby={newTabHintId}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-ui-md border border-ui-border px-5 text-sm font-medium text-ui-text! no-underline! hover:bg-ui-surface-muted hover:text-ui-text! focus-visible:outline-offset-4!"
          >
            <FileText aria-hidden="true" focusable="false" className="h-4 w-4" />
            {t('home.resumeLink')}
          </Link>
          <LinkButton
            to="/tic-tac-toe"
            variant="secondary"
            className="min-h-12 gap-2 rounded-ui-md border-ui-accent/40 bg-ui-accent/10 px-5 text-sm font-medium text-ui-accent hover:bg-ui-accent/15"
          >
            <Gamepad2 aria-hidden="true" focusable="false" className="h-4 w-4" />
            {t('home.playGame')}
          </LinkButton>
        </div>
      </div>
      <picture className="my-auto hidden lg:block lg:justify-self-end">
        <source
          media="(max-width: 1023px)"
          srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
        />
        <img
          src={`${import.meta.env.BASE_URL}images/profile.jpg`}
          alt={t('home.portraitAlt', { name: `${profile.firstName} ${profile.lastName}` })}
          width={768}
          height={512}
          decoding="async"
          className="motion-flip h-64 w-64 rounded-full border border-ui-border object-cover object-center"
        />
      </picture>
    </RevealSection>
  );
}
