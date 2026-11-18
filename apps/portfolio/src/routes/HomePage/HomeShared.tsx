import type { ReactNode } from 'react';
import { Link } from '@portfolio/ui';

/** External employer link with new-tab guidance and high-contrast focus treatment. */
export function EmployerLink({
  href,
  describedBy,
  children,
}: {
  href: string;
  describedBy?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-describedby={describedBy}
      className="w-fit font-medium text-ui-accent! decoration-ui-accent hover:text-ui-action-hover! hover:decoration-ui-action dark:hover:text-ui-text! dark:hover:decoration-ui-text focus-visible:outline-offset-4!"
    >
      {children}
    </Link>
  );
}

/** Section header pairing an uppercase eyebrow with an accented serif title. */
export function SectionHeading({
  eyebrow,
  title,
  id,
}: {
  eyebrow: string;
  title: string;
  id?: string;
}) {
  return (
    <div className="mb-10 flex items-end gap-5 border-b border-ui-border pb-5 sm:mb-12">
      <span aria-hidden="true" className="mb-2 h-8 w-1 shrink-0 bg-ui-accent" />
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent">
          {eyebrow}
        </p>
        <h2
          id={id}
          className="font-serif text-4xl font-medium tracking-tight text-ui-text sm:text-5xl"
        >
          {title}
        </h2>
      </div>
    </div>
  );
}
