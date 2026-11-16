import type { ComponentPropsWithRef } from 'react';

export type DropdownOptionProps = ComponentPropsWithRef<'option'>;

const dropdownOptionStyles = 'bg-ui-surface text-ui-text';

export function DropdownOption({ className = '', ...props }: DropdownOptionProps) {
  return <option {...props} className={`${dropdownOptionStyles} ${className}`.trim()} />;
}
