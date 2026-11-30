import { type ComponentPropsWithRef, type ReactElement } from 'react';
import styles from './Text.module.css';

export type TextVariant = 'body' | 'caption' | 'label';

type TextElement = 'div' | 'em' | 'label' | 'p' | 'small' | 'span' | 'strong';

type TextOwnProps<T extends TextElement> = {
  as?: T;
  variant?: TextVariant;
};

export type TextProps<T extends TextElement = 'span'> = TextOwnProps<T> &
  Omit<ComponentPropsWithRef<T>, keyof TextOwnProps<T>>;

function TextBase({ as, variant = 'body', className = '', ...props }: TextProps<'span'>) {
  const Component = (as ?? 'span') as 'span';

  return (
    <Component
      {...props}
      data-variant={variant}
      className={`${styles.text} ${styles[variant]} ${className}`.trim()}
    />
  );
}

type PolymorphicText = <T extends TextElement = 'span'>(props: TextProps<T>) => ReactElement | null;

export const Text = TextBase as PolymorphicText;
