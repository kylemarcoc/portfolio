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
      rel="noopener noreferrer"
      aria-describedby={describedBy}
      className="w-fit font-medium text-ui-accent! decoration-ui-accent/70 hover:text-ui-accent-hover! hover:decoration-ui-accent-hover! focus-visible:outline-offset-4!"
    >
      {children}
    </Link>
  );
}

/** Section header pairing a subtle label and heading. */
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
    <div className="mb-8 border-b border-ui-border/70 pb-4 sm:mb-10">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ui-accent">{eyebrow}</p>
      <h2
        id={id}
        className="mt-1 font-sans text-2xl font-semibold tracking-[-0.02em] text-ui-text sm:text-3xl"
      >
        {title}
      </h2>
    </div>
  );
}
