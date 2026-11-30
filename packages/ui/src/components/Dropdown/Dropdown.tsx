import type { ComponentPropsWithRef } from 'react';
import { fieldStyles } from '../fieldStyles';

export type DropdownProps = ComponentPropsWithRef<'select'>;

const dropdownStyles = `${fieldStyles.field} ${fieldStyles.dropdown}`;

export function Dropdown({ className = '', ...props }: DropdownProps) {
  return <select {...props} className={`${dropdownStyles} ${className}`.trim()} />;
}
