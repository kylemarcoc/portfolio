import { useCallback, useLayoutEffect } from 'react';
import { defaultRangeExtractor } from '@tanstack/react-virtual';
import { useVirtualizedList } from '../VirtualizedList/useVirtualizedList';
import type { VirtualizedDropdownOption } from './virtualizedDropdownUtils';

type VirtualizedDropdownOptionListProps = {
  id: string;
  labelledBy: string;
  options: readonly VirtualizedDropdownOption[];
  activeIndex: number;
  selectedValue: string;
  height: number;
  optionHeight: number;
  overscan: number;
  emptyMessage: string;
  onSelect: (index: number) => void;
};

/** Virtualized listbox popup content for `VirtualizedDropdown`. */
export function VirtualizedDropdownOptionList({
  id,
  labelledBy,
  options,
  activeIndex,
  selectedValue,
  height,
  optionHeight,
  overscan,
  emptyMessage,
  onSelect,
}: VirtualizedDropdownOptionListProps) {
  const getItemKey = useCallback((index: number) => options[index].value, [options]);
  const rangeExtractor = useCallback(
    (range: Parameters<typeof defaultRangeExtractor>[0]) => {
      const indexes = defaultRangeExtractor(range);
      // Keep the aria-activedescendant target mounted even during pointer scrolling.
      if (activeIndex >= 0 && !indexes.includes(activeIndex)) {
        indexes.push(activeIndex);
        indexes.sort((a, b) => a - b);
      }
      return indexes;
    },
    [activeIndex],
  );
  const { scrollElementRef, virtualizer } = useVirtualizedList({
    count: options.length,
    estimateSize: optionHeight,
    overscan,
    getItemKey,
    rangeExtractor,
    initialRect: { width: 0, height },
  });

  useLayoutEffect(() => {
    if (activeIndex >= 0) virtualizer.scrollToIndex(activeIndex, { align: 'auto' });
  }, [activeIndex, virtualizer]);

  return (
    <>
      <div
        ref={scrollElementRef}
        id={id}
        role="listbox"
        aria-labelledby={labelledBy}
        className="overflow-auto overscroll-contain"
        style={{ height: options.length ? Math.min(height, options.length * optionHeight) : 0 }}
        onMouseDown={(event) => event.preventDefault()}
      >
        <div
          role="presentation"
          style={{ height: virtualizer.getTotalSize(), position: 'relative', width: '100%' }}
        >
          {virtualizer.getVirtualItems().map((row) => {
            const option = options[row.index];
            return (
              <div
                id={`${id}-option-${encodeURIComponent(option.value)}`}
                key={row.key}
                role="option"
                aria-selected={option.value === selectedValue}
                aria-disabled={option.disabled || undefined}
                aria-posinset={row.index + 1}
                aria-setsize={options.length}
                data-active={row.index === activeIndex || undefined}
                className="flex cursor-pointer items-center truncate px-ui-3 text-ui-text hover:bg-ui-surface-muted aria-selected:font-semibold aria-disabled:cursor-not-allowed aria-disabled:text-ui-on-disabled aria-disabled:hover:bg-transparent data-active:bg-ui-action data-active:text-ui-on-action"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: row.size,
                  transform: `translateY(${row.start}px)`,
                }}
                onClick={() => onSelect(row.index)}
                title={option.label}
              >
                <span className="truncate">{option.label}</span>
              </div>
            );
          })}
        </div>
      </div>
      {options.length === 0 && (
        <p role="status" className="m-0 px-ui-3 py-ui-2 text-ui-text-muted">
          {emptyMessage}
        </p>
      )}
    </>
  );
}
