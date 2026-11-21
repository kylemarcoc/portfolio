import { useId } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { COLOR_PRESETS } from '../constants/game-config';
import { getContrastTextColor } from '../utils/game-engine';

export interface PlayerColorPickerProps {
  color: string;
  playerLabel: string;
  onColorChange: (color: string) => void;
}

/** Preset swatches and custom color selector reused across pre-room setup and in-game controls. */
export function PlayerColorPicker({ color, playerLabel, onColorChange }: PlayerColorPickerProps) {
  const { t } = useTranslation();
  const customColorId = useId();
  const normalizedSelected = color.toLowerCase();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-ui-text-muted">
          {t('ticTacToe.setup.colorLabel')}
        </span>
        <label
          htmlFor={customColorId}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-ui-sm border border-ui-border bg-ui-surface-muted px-2 py-1 text-xs font-medium text-ui-text hover:border-ui-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ui-focus"
        >
          <input
            id={customColorId}
            type="color"
            value={color}
            aria-label={t('ticTacToe.setup.customColorAria', { player: playerLabel })}
            onChange={(event) => onColorChange(event.target.value)}
            className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
          />
          <span>{t('ticTacToe.setup.customColor')}</span>
        </label>
      </div>

      <div
        role="group"
        aria-label={t('ticTacToe.setup.colorPresetsAria', { player: playerLabel })}
        className="mt-2 flex flex-wrap gap-1.5"
      >
        {COLOR_PRESETS.map((preset) => {
          const isSelected = normalizedSelected === preset.hex.toLowerCase();
          const checkColor = getContrastTextColor(preset.hex);
          return (
            <button
              key={preset.id}
              type="button"
              aria-label={t(`ticTacToe.colors.${preset.id}`)}
              aria-pressed={isSelected}
              onClick={() => onColorChange(preset.hex)}
              style={{ backgroundColor: preset.hex, color: checkColor }}
              className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full border transition-transform hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100 ${
                isSelected
                  ? 'border-ui-text ring-2 ring-ui-focus ring-offset-2 ring-offset-ui-surface'
                  : 'border-black/15 dark:border-white/20'
              }`}
            >
              {isSelected && <Check aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
