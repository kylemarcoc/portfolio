import type { ComponentPropsWithRef } from 'react';
import { fieldBaseStyles } from '../fieldStyles';

export type DropdownProps = ComponentPropsWithRef<'select'>;

const dropdownStyles = `${fieldBaseStyles} cursor-pointer`;

export function Dropdown({ className = '', ...props }: DropdownProps) {
  return <select {...props} className={`${dropdownStyles} ${className}`.trim()} />;
}
