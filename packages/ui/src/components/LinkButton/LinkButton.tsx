import type { ComponentPropsWithRef } from 'react';
import { Link } from 'react-router-dom';
import styles from '../Button/Button.module.css';
import type { ButtonVariant } from '../Button/Button.types';

export type LinkButtonVariant = ButtonVariant;

export type LinkButtonProps = ComponentPropsWithRef<typeof Link> & {
  variant?: LinkButtonVariant;
};

export function LinkButton({ variant = 'primary', className = '', ...props }: LinkButtonProps) {
  return (
    <Link
      {...props}
      className={`${styles.button} ${styles[variant]} ${styles.default} ${className}`.trim()}
    />
  );
}
