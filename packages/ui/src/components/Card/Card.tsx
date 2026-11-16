import type { ComponentPropsWithRef } from 'react';

export type CardVariant = 'outlined' | 'elevated';

export type CardProps = ComponentPropsWithRef<'div'> & {
  variant?: CardVariant;
};

const variants: Record<CardVariant, string> = {
  outlined: '',
  elevated: 'shadow-ui-card',
};

export function Card({ variant = 'outlined', className = '', ...props }: CardProps) {
  return (
    <div
      {...props}
      className={`my-ui-4 min-w-0 rounded-ui-panel border border-ui-accent/40 bg-ui-surface p-ui-4 font-ui-sans text-ui-text ring-1 ring-ui-accent/15 sm:p-ui-6 dark:border-ui-text-muted/35 dark:ring-ui-text-muted/15 ${variants[variant]} ${className}`.trim()}
    />
  );
}
