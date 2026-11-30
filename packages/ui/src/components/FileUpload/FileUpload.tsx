import type { ComponentPropsWithRef } from 'react';
import { fieldStyles } from '../fieldStyles';

export type FileUploadProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'value' | 'defaultValue' | 'children'
>;

const fileUploadStyles = `${fieldStyles.field} ${fieldStyles.fileUpload}`;

export function FileUpload({ className = '', ...props }: FileUploadProps) {
  return <input {...props} type="file" className={`${fileUploadStyles} ${className}`.trim()} />;
}
