import type { ComponentPropsWithRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'default' | 'icon';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  /** Visual treatment shared with LinkButton. Defaults to primary. */
  variant?: ButtonVariant;
  /** Icon buttons require an accessible name, such as aria-label. */
  size?: ButtonSize;
  /** Disables activation and shows a spinner while preserving the label and dimensions. */
  loading?: boolean;
}
