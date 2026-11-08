import { LoaderCircle } from 'lucide-react';
import styles from './Button.module.css';
import type { ButtonProps } from './Button.types';

export type { ButtonProps, ButtonSize, ButtonVariant } from './Button.types';

/** A native button that defaults to type="button" to avoid accidental form submission. */
export function Button({
  type = 'button',
  variant = 'primary',
  size = 'default',
  loading = false,
  disabled,
  children,
  'aria-busy': ariaBusy,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading ? true : ariaBusy}
      className={`${styles.button} ${styles[variant]} ${styles[size]} ${className}`.trim()}
    >
      <span className={`${styles.content}${loading ? ` ${styles.loadingContent}` : ''}`}>
        {children}
      </span>
      {loading && <LoaderCircle aria-hidden="true" focusable="false" className={styles.spinner} />}
    </button>
  );
}
