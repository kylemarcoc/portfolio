import type { ComponentPropsWithRef } from 'react';
import styles from './Footer.module.css';

export type FooterProps = ComponentPropsWithRef<'footer'>;

export function Footer({ className = '', ...props }: FooterProps) {
  return <footer {...props} className={`${styles.footer} ${className}`.trim()} />;
}
