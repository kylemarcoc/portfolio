import { describe, expect, it } from 'vitest';
import {
  findBoundaryOptionIndex,
  findNextEnabledOptionIndex,
  findTypeaheadMatchIndex,
  resolveActiveOptionIndex,
  type VirtualizedDropdownOption,
} from './virtualizedDropdownUtils';

const sampleOptions: VirtualizedDropdownOption[] = [
  { value: 'a', label: 'Apple', disabled: true },
  { value: 'b', label: 'Apricot' },
  { value: 'c', label: 'Banana' },
  { value: 'd', label: 'Blueberry', disabled: true },
  { value: 'e', label: 'Cherry' },
];

describe('virtualizedDropdownUtils', () => {
  it('finds first and last enabled boundaries while skipping disabled options', () => {
    expect(findBoundaryOptionIndex(sampleOptions, 1)).toBe(1);
    expect(findBoundaryOptionIndex(sampleOptions, -1)).toBe(4);
    expect(findBoundaryOptionIndex([{ value: 'x', label: 'Only', disabled: true }], 1)).toBe(-1);
  });

  it('finds the next enabled option in either direction', () => {
    expect(findNextEnabledOptionIndex(sampleOptions, 2, 1)).toBe(4);
    expect(findNextEnabledOptionIndex(sampleOptions, 4, -1)).toBe(2);
    expect(findNextEnabledOptionIndex(sampleOptions, 1, -1)).toBe(-1);
  });

  it('supports single-char cycling and multi-char typeahead without matching disabled items', () => {
    expect(findTypeaheadMatchIndex(sampleOptions, 'a', 0)).toBe(1);
    expect(findTypeaheadMatchIndex(sampleOptions, 'bl', 0)).toBe(-1);
    expect(findTypeaheadMatchIndex(sampleOptions, 'ch', 0)).toBe(4);
  });

  it('falls back cleanly when candidate or selected option is disabled or missing', () => {
    expect(resolveActiveOptionIndex(sampleOptions, 0, 2, 1)).toBe(2);
    expect(resolveActiveOptionIndex(sampleOptions, 2, 0, 1)).toBe(2);
    expect(resolveActiveOptionIndex(sampleOptions, 0, 3, 1)).toBe(1);
  });
});
