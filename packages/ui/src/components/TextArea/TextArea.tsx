import type { ComponentPropsWithRef } from 'react';
import { fieldStyles } from '../fieldStyles';

export type TextAreaProps = ComponentPropsWithRef<'textarea'>;

const textAreaStyles = `${fieldStyles.field} ${fieldStyles.textarea}`;

export function TextArea({ className = '', ...props }: TextAreaProps) {
  return <textarea {...props} className={`${textAreaStyles} ${className}`.trim()} />;
}
