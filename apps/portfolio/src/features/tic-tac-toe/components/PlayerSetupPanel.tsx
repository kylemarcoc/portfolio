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

interface RemotePlayerCardProps {
  label: string;
  mark: PlayerMark | null;
  playerName?: string;
  color?: string;
  badgeText?: string;
  waitingTitle?: string;
  hint?: string;
}

function RemotePlayerCard({
  label,
  mark,
  playerName,
  color,
  badgeText,
  waitingTitle,
  hint,
}: RemotePlayerCardProps) {
  const { t } = useTranslation();

  if (!playerName || !color || !mark) {
    return (
      <div className="flex flex-col justify-between rounded-ui-md border border-dashed border-ui-border bg-ui-surface p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ui-text-muted">
            <Globe aria-hidden="true" focusable="false" className="h-4 w-4 text-ui-accent" />
            {label}
          </span>
          {mark && (
            <span className="text-[11px] font-medium text-ui-text-muted">
              {t('ticTacToe.setup.markLabel', { mark })}
            </span>
          )}
        </div>
        <div className="mt-4">
          {waitingTitle && <p className="text-sm font-semibold text-ui-text">{waitingTitle}</p>}
          {hint && <p className="mt-1 text-xs leading-5 text-ui-text-muted">{hint}</p>}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col justify-between rounded-ui-md border border-ui-border bg-ui-surface p-3.5"
      style={{ borderTopWidth: '3px', borderTopColor: color }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ui-text">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-ui-sm border"
            style={{
              backgroundColor: hexToRgba(color, 0.14),
              borderColor: hexToRgba(color, 0.4),
            }}
          >
            <PlayerMarkIcon
              mark={mark}
              color={color}
              sizeClassName="h-3.5 w-3.5"
              strokeWidth={14}
            />
          </span>
          <span>{label}</span>
          {badgeText && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold tracking-normal text-emerald-700 dark:text-emerald-300">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {badgeText}
            </span>
          )}
        </span>
        <span className="text-[11px] font-medium text-ui-text-muted">
          {t('ticTacToe.setup.markLabel', { mark })}
        </span>
      </div>

      <div className="rounded-ui-md border border-ui-border bg-ui-surface-muted px-3 py-2">
        <p className="truncate text-sm font-semibold text-ui-text" title={playerName}>
          {playerName}
        </p>
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-ui-text-muted">
        <span
          aria-hidden="true"
          className="h-4 w-4 rounded-full border border-black/15 dark:border-white/20"
          style={{ backgroundColor: color }}
        />
        <span className="font-mono uppercase">{color}</span>
      </div>
    </div>
  );
}

interface PlayerSetupPanelProps {
  soundEnabled: boolean;
  player1Config: PlayerConfig;
  player2Config: PlayerConfig;
  player1DisplayName: string;
  player2DisplayName: string;
  online: OnlineRoomState;
  onPlayerNameChange: (role: PlayerRole, name: string) => void;
  onPlayerColorChange: (role: PlayerRole, color: string) => void;
  onToggleSound: () => void;
  onCreateOnlineRoom: () => string | null;
  onJoinOnlineRoom: (roomCode: string) => boolean;
  onLeaveOnlineRoom: () => void;
}

/** Online room lobby, sound toggle, and player customization controls. */
export function PlayerSetupPanel({
  soundEnabled,
  player1Config,
  player2Config,
  player1DisplayName,
  player2DisplayName,
  online,
  onPlayerNameChange,
  onPlayerColorChange,
  onToggleSound,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onLeaveOnlineRoom,
}: PlayerSetupPanelProps) {
  const { t } = useTranslation();

  const isInRoom = online.roomCode !== null;

  return (
    <Card
      variant={isInRoom ? 'outlined' : 'elevated'}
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

      {!isInRoom ? (
        <>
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
            onLeaveRoom={onLeaveOnlineRoom}
          />
        </>
      ) : (
        <>
          <OnlineRoomLobby
            online={online}
            onCreateRoom={onCreateOnlineRoom}
            onJoinRoom={onJoinOnlineRoom}
            onLeaveRoom={onLeaveOnlineRoom}
          />

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {online.localSeat === null ? (
              <>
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
                <RemotePlayerCard
                  label={t('ticTacToe.setup.opponentSlotLabel')}
                  mark={null}
                  waitingTitle={
                    online.status === 'connecting'
                      ? t('ticTacToe.online.statusConnecting', { code: online.roomCode })
                      : t('ticTacToe.setup.waitingOpponentCardTitle')
                  }
                  hint={t('ticTacToe.setup.waitingOpponentCardHint')}
                />
              </>
            ) : online.localSeat === 'player1' ? (
              <>
                <PlayerCustomizer
                  role="player1"
                  mark="X"
                  label={t('ticTacToe.setup.player1Label')}
                  placeholder={t('ticTacToe.defaults.player1')}
                  config={player1Config}
                  badgeText={t('ticTacToe.setup.youBadge')}
                  onNameChange={onPlayerNameChange}
                  onColorChange={onPlayerColorChange}
                />
                {online.guestParticipant ? (
                  <RemotePlayerCard
                    label={t('ticTacToe.setup.player2Label')}
                    mark="O"
                    playerName={player2DisplayName}
                    color={player2Config.color}
                    badgeText={t('ticTacToe.setup.liveBadge')}
                  />
                ) : (
                  <RemotePlayerCard
                    label={t('ticTacToe.setup.player2Label')}
                    mark="O"
                    waitingTitle={t('ticTacToe.setup.waitingOpponentCardTitle')}
                    hint={t('ticTacToe.setup.waitingOpponentCardHint')}
                  />
                )}
              </>
            ) : (
              <>
                {online.hostParticipant ? (
                  <RemotePlayerCard
                    label={t('ticTacToe.setup.player1Label')}
                    mark="X"
                    playerName={player1DisplayName}
                    color={player1Config.color}
                    badgeText={t('ticTacToe.setup.liveBadge')}
                  />
                ) : (
                  <RemotePlayerCard
                    label={t('ticTacToe.setup.player1Label')}
                    mark="X"
                    waitingTitle={t('ticTacToe.setup.waitingOpponentCardTitle')}
                    hint={t('ticTacToe.setup.waitingOpponentCardHint')}
                  />
                )}
                <PlayerCustomizer
                  role="player2"
                  mark="O"
                  label={t('ticTacToe.setup.player2Label')}
                  placeholder={t('ticTacToe.defaults.player2')}
                  config={player2Config}
                  badgeText={t('ticTacToe.setup.youBadge')}
                  onNameChange={onPlayerNameChange}
                  onColorChange={onPlayerColorChange}
                />
              </>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
