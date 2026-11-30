import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type FormEventHandler,
  type KeyboardEvent,
} from 'react';
import { ChevronDown } from 'lucide-react';
import { fieldStyles } from '../../fieldStyles';
import { VirtualizedDropdownOptionList } from './VirtualizedDropdownOptionList';
import {
  findBoundaryOptionIndex,
  findNextEnabledOptionIndex,
  findTypeaheadMatchIndex,
  resolveActiveOptionIndex,
  type VirtualizedDropdownOption,
} from './virtualizedDropdownUtils';

export type { VirtualizedDropdownOption };

export type VirtualizedDropdownProps = Omit<
  ComponentPropsWithRef<'button'>,
  | 'children'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onInvalid'
  | 'type'
  | 'role'
  | 'aria-expanded'
  | 'aria-controls'
  | 'aria-activedescendant'
  | 'aria-haspopup'
> & {
  options: readonly VirtualizedDropdownOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  required?: boolean;
  onInvalid?: FormEventHandler<HTMLSelectElement>;
  /** Maximum popup height in pixels. */
  height?: number;
  /** Fixed, single-line option height in pixels. */
  optionHeight?: number;
  overscan?: number;
};

const triggerStyles = `${fieldStyles.field} ${fieldStyles.virtualizedTrigger}`;

/** Accessible, virtualized single-select combobox for large option collections. */
export function VirtualizedDropdown({
  options,
  value,
  defaultValue = '',
  onValueChange,
  placeholder = 'Choose an option',
  emptyMessage = 'No options available',
  required,
  onInvalid,
  height = 240,
  optionHeight = 40,
  overscan = 5,
  id,
  ref,
  name,
  form,
  disabled,
  className = '',
  onClick,
  onKeyDown,
  onBlur,
  'aria-invalid': ariaInvalid,
  'aria-describedby': describedBy,
  ...props
}: VirtualizedDropdownProps) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listId = `${triggerId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const formControlRef = useRef<HTMLSelectElement>(null);
  const typeahead = useRef({ text: '', time: 0 });
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [menu, setMenu] = useState<{ activeValue: string | null } | null>(null);
  const [prevDisabled, setPrevDisabled] = useState(disabled);
  if (disabled !== prevDisabled) {
    setPrevDisabled(disabled);
    if (disabled) setMenu(null);
  }
  const [validationMessage, setValidationMessage] = useState('');
  const [placement, setPlacement] = useState({ above: false, height });
  const optionIndices = useMemo(
    () => new Map(options.map((option, index) => [option.value, index])),
    [options],
  );
  const selectedIndex = optionIndices.get(value ?? internalValue) ?? -1;
  const selectedOption = options[selectedIndex];
  const selectedValue = selectedOption?.value ?? '';
  const errorMessage = selectedValue === '' ? validationMessage : '';
  const open = menu !== null && !disabled;
  const firstEnabled = options.findIndex((option) => !option.disabled);
  const candidateIndex =
    menu?.activeValue == null ? -1 : (optionIndices.get(menu.activeValue) ?? -1);
  const activeIndex = resolveActiveOptionIndex(
    options,
    candidateIndex,
    selectedIndex,
    firstEnabled,
  );
  const rowHeight = Math.max(1, optionHeight);
  const popupHeight = Math.max(1, height);

  const setTriggerRef = useCallback(
    (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
      if (typeof ref === 'function') {
        const cleanup = ref(node);
        if (typeof cleanup === 'function') {
          return () => {
            triggerRef.current = null;
            cleanup();
          };
        }
        return undefined;
      }
      if (ref) {
        ref.current = node;
      }
      return undefined;
    },
    [ref],
  );

  const close = useCallback(() => {
    setMenu(null);
    typeahead.current = { text: '', time: 0 };
  }, []);

  useEffect(() => {
    if (disabled) {
      typeahead.current = { text: '', time: 0 };
    }
  }, [disabled]);

  useEffect(() => {
    if (!open) return;
    const onOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', onOutsidePointer);
    return () => document.removeEventListener('pointerdown', onOutsidePointer);
  }, [open, close]);

  useEffect(() => {
    const owner = formControlRef.current?.form;
    if (!owner) return;
    const onReset = (event: Event) => {
      // Other reset handlers may cancel the native action.
      queueMicrotask(() => {
        if (event.defaultPrevented) return;
        if (value === undefined) setInternalValue(defaultValue);
        if (formControlRef.current) formControlRef.current.value = value ?? defaultValue;
        setValidationMessage('');
        close();
      });
    };
    owner.addEventListener('reset', onReset);
    return () => owner.removeEventListener('reset', onReset);
  }, [form, value, defaultValue, close]);

  useLayoutEffect(() => {
    if (!open) return;
    const updatePlacement = () => {
      const bounds = triggerRef.current?.getBoundingClientRect();
      if (!bounds) return;
      const below = Math.max(1, window.innerHeight - bounds.bottom - 8);
      const above = Math.max(1, bounds.top - 8);
      const desired = Math.min(popupHeight, Math.max(1, options.length) * rowHeight);
      const showAbove = below < desired && above > below;
      const availableHeight = Math.min(popupHeight, showAbove ? above : below);
      setPlacement((previous) =>
        previous.above === showAbove && previous.height === availableHeight
          ? previous
          : { above: showAbove, height: availableHeight },
      );
    };
    updatePlacement();
    window.addEventListener('resize', updatePlacement);
    window.addEventListener('scroll', updatePlacement, true);
    return () => {
      window.removeEventListener('resize', updatePlacement);
      window.removeEventListener('scroll', updatePlacement, true);
    };
  }, [open, popupHeight, options.length, rowHeight]);

  function select(index: number) {
    const option = options[index];
    if (triggerRef.current?.matches(':disabled') || !option || option.disabled) return;
    if (value === undefined) setInternalValue(option.value);
    if (option.value !== selectedValue) onValueChange?.(option.value);
    setValidationMessage('');
    close();
  }

  function activate(index: number) {
    setMenu({ activeValue: options[index]?.value ?? null });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    onKeyDown?.(event);
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      triggerRef.current?.matches(':disabled')
    ) {
      return;
    }

    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
      return;
    }
    if (event.key === 'Tab') {
      if (open) {
        select(activeIndex);
        close();
      }
      return;
    }
    if (event.altKey && event.key === 'ArrowUp' && open) {
      event.preventDefault();
      select(activeIndex);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      if (!(event.altKey && event.key === 'ArrowDown')) return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) select(activeIndex);
      else activate(activeIndex);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      activate(findBoundaryOptionIndex(options, event.key === 'Home' ? 1 : -1));
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        activate(activeIndex);
        return;
      }
      const nextIndex = findNextEnabledOptionIndex(
        options,
        activeIndex,
        event.key === 'ArrowDown' ? 1 : -1,
      );
      if (nextIndex >= 0) activate(nextIndex);
      return;
    }
    if (event.key.length !== 1) return;
    event.preventDefault();
    const time = Date.now();
    const previous = typeahead.current;
    const text = (time - previous.time < 700 ? previous.text : '') + event.key.toLocaleLowerCase();
    typeahead.current = { text, time };
    const matchedIndex = findTypeaheadMatchIndex(options, text, open ? activeIndex : selectedIndex);
    if (matchedIndex >= 0) {
      activate(matchedIndex);
      return;
    }
    if (!open) activate(activeIndex);
  }

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        {...props}
        ref={setTriggerRef}
        id={triggerId}
        type="button"
        form={form}
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0
            ? `${listId}-option-${encodeURIComponent(options[activeIndex].value)}`
            : undefined
        }
        aria-required={required || undefined}
        aria-invalid={errorMessage ? true : ariaInvalid}
        aria-describedby={
          [describedBy, errorMessage ? `${triggerId}-error` : ''].filter(Boolean).join(' ') ||
          undefined
        }
        className={`${triggerStyles} ${className}`.trim()}
        onKeyDown={handleKeyDown}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || event.currentTarget.matches(':disabled')) return;
          if (open) close();
          else activate(activeIndex);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (!rootRef.current?.contains(event.relatedTarget)) close();
        }}
      >
        <span className={selectedOption ? 'truncate' : 'truncate text-ui-text-muted'}>
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0" />
      </button>
      <select
        ref={formControlRef}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        name={name}
        form={form}
        disabled={disabled}
        required={required}
        value={selectedValue}
        onChange={() => {}}
        onInvalid={(event) => {
          event.preventDefault();
          setValidationMessage(event.currentTarget.validationMessage);
          const ownerForm = event.currentTarget.form;
          const firstInvalid = ownerForm
            ? Array.from(ownerForm.elements).find(
                (element) => element instanceof HTMLElement && element.matches(':invalid'),
              )
            : event.currentTarget;
          if (firstInvalid === event.currentTarget) {
            triggerRef.current?.focus();
          }
          onInvalid?.(event);
        }}
      >
        <option value="" />
        {selectedValue !== '' && <option value={selectedValue}>{selectedOption?.label}</option>}
      </select>
      {errorMessage && (
        <p id={`${triggerId}-error`} className="mt-ui-2 text-sm text-ui-error">
          {errorMessage}
        </p>
      )}
      {open && (
        <div
          className={`absolute inset-x-0 z-50 overflow-hidden rounded-ui-md border border-ui-border bg-ui-surface text-ui-text shadow-ui-card ${placement.above ? 'bottom-full mb-ui-1' : 'top-full mt-ui-1'}`}
        >
          <VirtualizedDropdownOptionList
            id={listId}
            labelledBy={props['aria-labelledby'] ?? triggerId}
            options={options}
            activeIndex={activeIndex}
            selectedValue={selectedValue}
            height={placement.height}
            optionHeight={rowHeight}
            overscan={Math.max(0, overscan)}
            emptyMessage={emptyMessage}
            onSelect={(index) => {
              select(index);
              triggerRef.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}
