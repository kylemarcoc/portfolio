import type { ComponentPropsWithRef } from 'react';
import { fieldBaseStyles } from '../fieldStyles';

export type TextInputProps = ComponentPropsWithRef<'input'>;

const textInputStyles = `${fieldBaseStyles} placeholder:text-ui-text-muted`;

export function TextInput({ className = '', ...props }: TextInputProps) {
  return <input {...props} className={`${textInputStyles} ${className}`.trim()} />;
}
