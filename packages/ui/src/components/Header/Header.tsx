import type { ComponentPropsWithRef } from 'react';
import styles from './Header.module.css';

export type HeaderProps = ComponentPropsWithRef<'header'>;

export function Header({ className = '', ...props }: HeaderProps) {
  return <header {...props} className={`${styles.header} ${className}`.trim()} />;
}
