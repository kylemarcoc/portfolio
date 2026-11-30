import type { ComponentPropsWithRef } from 'react';
import styles from './Card.module.css';

export type CardVariant = 'outlined' | 'elevated';

export type CardProps = ComponentPropsWithRef<'div'> & {
  variant?: CardVariant;
};

export function Card({ variant = 'outlined', className = '', ...props }: CardProps) {
  return (
    <div
      {...props}
      data-variant={variant}
      className={`${styles.card} ${variant === 'elevated' ? styles.elevated : ''} ${className}`.trim()}
    />
  );
}
