import type { ComponentPropsWithRef } from 'react';
import { fieldBaseStyles } from '../fieldStyles';

export type FileUploadProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'value' | 'defaultValue' | 'children'
>;

const fileUploadStyles = `${fieldBaseStyles} cursor-pointer file:me-ui-3 file:cursor-pointer file:rounded-ui-sm file:border file:border-transparent file:bg-ui-action file:px-ui-3 file:py-ui-2 file:font-semibold file:text-ui-on-action disabled:file:cursor-not-allowed disabled:file:border-ui-border disabled:file:bg-ui-canvas disabled:file:text-ui-on-disabled`;

export function FileUpload({ className = '', ...props }: FileUploadProps) {
  return <input {...props} type="file" className={`${fileUploadStyles} ${className}`.trim()} />;
}
