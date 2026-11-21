import { useId } from 'react';
import { Globe, Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card, TextInput } from '@portfolio/ui';
import { PLAYER_NAME_MAX_LENGTH } from '../constants/game-config';
import type {
  OnlineRoomState,
  OnlineRoomVisibility,
  PlayerConfig,
  PlayerMark,
  PlayerRole,
} from '../types/tic-tac-toe.types';
import { hexToRgba } from '../utils/game-engine';
import { OnlineRoomLobby } from './OnlineRoomLobby';
import { PlayerColorPicker } from './PlayerColorPicker';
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
        <PlayerColorPicker
          color={config.color}
          playerLabel={label}
          onColorChange={(color) => onColorChange(role, color)}
        />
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
  onCreateOnlineRoom: (visibility?: OnlineRoomVisibility) => string | null;
  onJoinOnlineRoom: (roomCode: string) => boolean;
  onChangeOnlineRoomVisibility: (visibility: OnlineRoomVisibility) => void;
  onClearOnlineError?: () => void;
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
  onChangeOnlineRoomVisibility,
  onClearOnlineError,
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
        onChangeVisibility={onChangeOnlineRoomVisibility}
        onClearError={onClearOnlineError}
      />
    </Card>
  );
}
