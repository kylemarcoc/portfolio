import { useId } from 'react';
import { Check, Globe, Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card, TextInput } from '@portfolio/ui';
import { COLOR_PRESETS, PLAYER_NAME_MAX_LENGTH } from '../constants/game-config';
import type {
  OnlineRoomState,
  PlayerConfig,
  PlayerMark,
  PlayerRole,
} from '../types/tic-tac-toe.types';
import { getContrastTextColor, hexToRgba } from '../utils/game-engine';
import { OnlineRoomLobby } from './OnlineRoomLobby';
import { PlayerMarkIcon } from './PlayerMarkIcon';

interface PlayerCustomizerProps {
  role: PlayerRole;
  mark: PlayerMark;
  label: string;
  placeholder: string;
  config: PlayerConfig;
  badgeText?: string;
  markLabelOverride?: string;
  onNameChange: (role: PlayerRole, name: string) => void;
  onColorChange: (role: PlayerRole, color: string) => void;
}

function PlayerCustomizer({
  role,
  mark,
  label,
  placeholder,
  config,
  badgeText,
  markLabelOverride,
  onNameChange,
  onColorChange,
}: PlayerCustomizerProps) {
  const { t } = useTranslation();
  const nameInputId = useId();
  const customColorId = useId();
  const normalizedSelected = config.color.toLowerCase();

  return (
    <div
      className="rounded-ui-md border border-ui-border bg-ui-surface p-3.5 transition-colors motion-reduce:transition-none"
      style={{ borderTopWidth: '3px', borderTopColor: config.color }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <label
          htmlFor={nameInputId}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ui-text"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-ui-sm border"
            style={{
              backgroundColor: hexToRgba(config.color, 0.14),
              borderColor: hexToRgba(config.color, 0.4),
            }}
          >
            <PlayerMarkIcon
              mark={mark}
              color={config.color}
              sizeClassName="h-3.5 w-3.5"
              strokeWidth={14}
            />
          </span>
          <span>{label}</span>
          {badgeText && (
            <span className="rounded-full bg-ui-surface-muted px-2 py-0.5 text-[10px] font-semibold tracking-normal text-ui-accent">
              {badgeText}
            </span>
          )}
        </label>
        <span className="text-[11px] font-medium text-ui-text-muted">
          {markLabelOverride ?? t('ticTacToe.setup.markLabel', { mark })}
        </span>
      </div>

      <TextInput
        id={nameInputId}
        type="text"
        maxLength={PLAYER_NAME_MAX_LENGTH}
        value={config.name}
        placeholder={placeholder}
        onChange={(event) => onNameChange(role, event.target.value)}
        className="min-h-10 py-1.5 text-sm"
      />

      <div className="mt-3">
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
              value={config.color}
              aria-label={t('ticTacToe.setup.customColorAria', { player: label })}
              onChange={(event) => onColorChange(role, event.target.value)}
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
            <span>{t('ticTacToe.setup.customColor')}</span>
          </label>
        </div>

        <div
          role="group"
          aria-label={t('ticTacToe.setup.colorPresetsAria', { player: label })}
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
                onClick={() => onColorChange(role, preset.hex)}
                style={{ backgroundColor: preset.hex, color: checkColor }}
                className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full border transition-transform hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100 ${
                  isSelected
                    ? 'border-ui-text ring-2 ring-ui-focus ring-offset-2 ring-offset-ui-surface'
                    : 'border-black/15 dark:border-white/20'
                }`}
              >
                {isSelected && (
                  <Check aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface PlayerSetupPanelProps {
  soundEnabled: boolean;
  player1Config: PlayerConfig;
  online: OnlineRoomState;
  onPlayerNameChange: (role: PlayerRole, name: string) => void;
  onPlayerColorChange: (role: PlayerRole, color: string) => void;
  onToggleSound: () => void;
  onCreateOnlineRoom: () => string | null;
  onJoinOnlineRoom: (roomCode: string) => boolean;
}

/** Pre-room online profile customization, sound toggle, and room create/join actions. */
export function PlayerSetupPanel({
  soundEnabled,
  player1Config,
  online,
  onPlayerNameChange,
  onPlayerColorChange,
  onToggleSound,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
}: PlayerSetupPanelProps) {
  const { t } = useTranslation();

  return (
    <Card
      variant="elevated"
      className="[--ui-surface-default:var(--ui-surface-muted)]"
      style={{ marginBlock: 0 }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ui-text-muted">
          <Globe aria-hidden="true" focusable="false" className="h-3.5 w-3.5 text-ui-accent" />
          <span>{t('ticTacToe.online.panelTitle')}</span>
        </div>

        <Button
          variant="secondary"
          aria-pressed={soundEnabled}
          onClick={onToggleSound}
          className="min-h-9! px-3! py-1.5! text-xs!"
        >
          {soundEnabled ? (
            <Volume2 aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
          ) : (
            <VolumeX aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
          )}
          {soundEnabled ? t('ticTacToe.setup.soundOn') : t('ticTacToe.setup.soundOff')}
        </Button>
      </div>

      <div className="mt-4">
        <PlayerCustomizer
          role="player1"
          mark="X"
          label={t('ticTacToe.setup.yourProfileLabel')}
          placeholder={t('ticTacToe.defaults.player1')}
          config={player1Config}
          badgeText={t('ticTacToe.setup.youBadge')}
          markLabelOverride={t('ticTacToe.setup.pendingMarkLabel')}
          onNameChange={onPlayerNameChange}
          onColorChange={onPlayerColorChange}
        />
      </div>

      <OnlineRoomLobby
        online={online}
        onCreateRoom={onCreateOnlineRoom}
        onJoinRoom={onJoinOnlineRoom}
      />
    </Card>
  );
}
