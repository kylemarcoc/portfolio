import type { ComponentPropsWithRef } from 'react';
import { fieldStyles } from '../fieldStyles';

export type TextInputProps = ComponentPropsWithRef<'input'>;

export function TextInput({ className = '', ...props }: TextInputProps) {
  return <input {...props} className={`${fieldStyles.field} ${className}`.trim()} />;
}
