export type VirtualizedDropdownOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/**
 * Returns the first (`direction = 1`) or last (`direction = -1`) enabled option index,
 * or `-1` when no enabled options exist.
 */
export function findBoundaryOptionIndex(
  options: readonly VirtualizedDropdownOption[],
  direction: 1 | -1,
): number {
  for (
    let index = direction === 1 ? 0 : options.length - 1;
    index >= 0 && index < options.length;
    index += direction
  ) {
    if (!options[index].disabled) return index;
  }
  return -1;
}

/**
 * Returns the next enabled option index moving from `startIndex` in `direction`,
 * or `-1` when no enabled option exists in that direction.
 */
export function findNextEnabledOptionIndex(
  options: readonly VirtualizedDropdownOption[],
  startIndex: number,
  direction: 1 | -1,
): number {
  for (
    let index = startIndex + direction;
    index >= 0 && index < options.length;
    index += direction
  ) {
    if (!options[index].disabled) return index;
  }
  return -1;
}

/**
 * Finds the next matching enabled option index for single- or multi-character typeahead,
 * wrapping around `options`. Returns `-1` when no option matches.
 */
export function findTypeaheadMatchIndex(
  options: readonly VirtualizedDropdownOption[],
  query: string,
  baseIndex: number,
): number {
  if (options.length === 0 || query.length === 0) return -1;
  const repeated = Array.from(query).every((character) => character === query[0]);
  const search = repeated ? query[0] : query;
  const startIndex = Math.max(0, repeated ? baseIndex + 1 : baseIndex);

  for (let offset = 0; offset < options.length; offset++) {
    const index = (startIndex + offset) % options.length;
    if (!options[index].disabled && options[index].label.toLocaleLowerCase().startsWith(search)) {
      return index;
    }
  }
  return -1;
}

/**
 * Resolves the active option index from the explicit candidate, selected option, or first enabled option.
 */
export function resolveActiveOptionIndex(
  options: readonly VirtualizedDropdownOption[],
  candidateIndex: number,
  selectedIndex: number,
  firstEnabledIndex: number,
): number {
  if (candidateIndex >= 0 && !options[candidateIndex]?.disabled) {
    return candidateIndex;
  }
  if (selectedIndex >= 0 && !options[selectedIndex]?.disabled) {
    return selectedIndex;
  }
  return firstEnabledIndex;
}
