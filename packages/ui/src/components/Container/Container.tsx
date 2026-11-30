import type { ComponentPropsWithRef } from 'react';
import styles from './Container.module.css';

export type ContainerSize = 'sm' | 'md' | 'lg' | 'full';

export type ContainerProps = ComponentPropsWithRef<'div'> & {
  size?: ContainerSize;
};

export function Container({ size = 'lg', className = '', ...props }: ContainerProps) {
  return (
    <div
      {...props}
      data-size={size}
      className={`${styles.container} ${styles[size]} ${className}`.trim()}
    />
  );
}
