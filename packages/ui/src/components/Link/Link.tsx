import type { ComponentPropsWithRef } from 'react';
import styles from './Link.module.css';

export type LinkProps = ComponentPropsWithRef<'a'>;

export function Link({ className = '', ...props }: LinkProps) {
  return <a {...props} className={`${styles.link} ${className}`.trim()} />;
}
