import type { ComponentPropsWithRef } from 'react';
import { fieldBaseStyles } from '../fieldStyles';

export type TextAreaProps = ComponentPropsWithRef<'textarea'>;

const textAreaStyles = `${fieldBaseStyles} min-h-24 resize-y placeholder:text-ui-text-muted`;

export function TextArea({ className = '', ...props }: TextAreaProps) {
  return <textarea {...props} className={`${textAreaStyles} ${className}`.trim()} />;
}
