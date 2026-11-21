import { useState } from 'react';
import { Bot, DoorOpen, Globe, RotateCcw, UserPen, Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@portfolio/ui';
import type { OnlineRoomTransport } from '../api/supabase-realtime';
import { useTicTacToeGame } from '../hooks/useTicTacToeGame';
import type { BotDifficulty } from '../types/tic-tac-toe.types';
import { AvailableRoomsPanel } from './AvailableRoomsPanel';
import { ConfirmActionDialog } from './ConfirmActionDialog';
import { GameBoard } from './GameBoard';
import { GameHistoryPanel } from './GameHistoryPanel';
import { OnlineWaitingRoom } from './OnlineWaitingRoom';
import { PlayerProfileDialog } from './PlayerProfileDialog';
import { PlayerSetupPanel } from './PlayerSetupPanel';
import { TicTacToeTechStack } from './TicTacToeTechStack';

export interface TicTacToeGameProps {
  initialRoomCode?: string | null;
  onRoomCodeChange?: (roomCode: string | null) => void;
  onlineTransport?: OnlineRoomTransport;
}

type PendingDialog =
  | { kind: 'leaveRoom'; roomCode: string }
  | { kind: 'restartRound'; roomCode: string; roundSeq: number }
  | { kind: 'editProfile'; roomCode: string | null };

const BOT_DIFFICULTIES: readonly BotDifficulty[] = ['easy', 'medium', 'hard'];

/** Complete Tic Tac Toe experience with local AI solo play and Supabase Realtime online rooms. */
export function TicTacToeGame({
  initialRoomCode,
  onRoomCodeChange,
  onlineTransport,
}: TicTacToeGameProps = {}) {
  const { t } = useTranslation();
  const [pendingDialog, setPendingDialog] = useState<PendingDialog | null>(null);

  const game = useTicTacToeGame(
    {
      player1Name: t('ticTacToe.defaults.player1'),
      player2Name: t('ticTacToe.defaults.player2'),
      botName: t('ticTacToe.defaults.bot'),
    },
    {
      initialRoomCode,
      onRoomCodeChange,
      transport: onlineTransport,
    },
  );

  const isSinglePlayer = game.mode === 'single';
  const isInRoom = game.mode === 'online' && game.online.roomCode !== null;
  const hasBothPlayers =
    isInRoom &&
    game.online.status === 'connected' &&
    game.online.hostParticipant !== null &&
    game.online.guestParticipant !== null;

  const localPlayerName =
    game.mode === 'online' && game.online.localSeat === 'player2'
      ? game.player2DisplayName
      : game.player1DisplayName;
  const localPlayerRawName =
    game.mode === 'online' && game.online.localSeat === 'player2'
      ? game.player2Config.name
      : game.player1Config.name;
  const localPlayerPlaceholder =
    game.mode === 'online' && game.online.localSeat === 'player2'
      ? t('ticTacToe.defaults.player2')
      : t('ticTacToe.defaults.player1');
  const localPlayerColor =
    game.mode === 'online' && game.online.localSeat === 'player2'
      ? game.player2Config.color
      : game.player1Config.color;
  const localPlayerMark = game.mode === 'online' && game.online.localSeat === 'player2' ? 'O' : 'X';

  const isLeaveRoomDialogOpen =
    pendingDialog?.kind === 'leaveRoom' &&
    isInRoom &&
    game.online.status !== 'error' &&
    pendingDialog.roomCode === game.online.roomCode;

  const isRestartRoundDialogOpen =
    pendingDialog?.kind === 'restartRound' &&
    hasBothPlayers &&
    game.status === 'playing' &&
    game.canStartNewRound &&
    pendingDialog.roomCode === game.online.roomCode &&
    pendingDialog.roundSeq === game.online.roundSeq;

  const isEditProfileDialogOpen =
    pendingDialog?.kind === 'editProfile' &&
    (isSinglePlayer
      ? pendingDialog.roomCode === null
      : isInRoom &&
        game.online.status !== 'error' &&
        pendingDialog.roomCode === game.online.roomCode);

  const handleRequestLeaveRoom = () => {
    if (!isInRoom || game.online.status === 'error' || game.online.roomCode === null) {
      setPendingDialog(null);
      game.leaveOnlineRoom();
      return;
    }
    setPendingDialog({ kind: 'leaveRoom', roomCode: game.online.roomCode });
  };

  const handleConfirmLeaveRoom = () => {
    setPendingDialog(null);
    game.leaveOnlineRoom();
  };

  const handleRequestNewRound = () => {
    if (game.status === 'playing' && game.mode === 'online' && game.online.roomCode !== null) {
      setPendingDialog({
        kind: 'restartRound',
        roomCode: game.online.roomCode,
        roundSeq: game.online.roundSeq,
      });
      return;
    }
    setPendingDialog(null);
    game.startNewRound();
  };

  const handleConfirmRestartRound = () => {
    setPendingDialog(null);
    game.startNewRound();
  };

  const handleDismissDialog = () => {
    setPendingDialog(null);
  };

  const handleChangeLocalName = (name: string) => {
    game.setPlayerName('player1', name);
  };

  const handleChangeLocalColor = (color: string) => {
    game.setPlayerColor('player1', color);
  };

  const handleOpenProfileEditor = () => {
    if (isSinglePlayer) {
      setPendingDialog({ kind: 'editProfile', roomCode: null });
      return;
    }
    if (game.online.roomCode === null || game.online.status === 'error') {
      return;
    }
    setPendingDialog({ kind: 'editProfile', roomCode: game.online.roomCode });
  };

  return (
    <section aria-labelledby="tic-tac-toe-title" className="py-10 sm:py-14">
      <div className="mb-8 border-b border-ui-border pb-6">
        <p className="mb-2 flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ui-accent">
          <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-ui-accent" />
          {t('ticTacToe.eyebrow')}
        </p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              id="tic-tac-toe-title"
              className="font-serif text-4xl font-medium tracking-tight text-ui-text sm:text-5xl"
            >
              {t('ticTacToe.title')}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-ui-text-muted sm:text-base">
              {t('ticTacToe.description')}
            </p>
          </div>

          {!isInRoom && (
            <div
              role="group"
              aria-label={t('ticTacToe.setup.modeGroupLabel')}
              className="inline-flex rounded-full border border-ui-border bg-ui-surface-muted p-1"
            >
              <button
                type="button"
                aria-pressed={game.mode === 'online'}
                onClick={() => {
                  setPendingDialog(null);
                  game.setMode('online');
                }}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none ${
                  game.mode === 'online'
                    ? 'bg-ui-surface text-ui-text shadow-xs ring-1 ring-ui-border'
                    : 'text-ui-text-muted hover:text-ui-text'
                }`}
              >
                <Globe aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                <span>{t('ticTacToe.modes.online')}</span>
              </button>
              <button
                type="button"
                aria-pressed={game.mode === 'single'}
                onClick={() => {
                  setPendingDialog(null);
                  game.setMode('single');
                }}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none ${
                  game.mode === 'single'
                    ? 'bg-ui-surface text-ui-text shadow-xs ring-1 ring-ui-border'
                    : 'text-ui-text-muted hover:text-ui-text'
                }`}
              >
                <Bot aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                <span>{t('ticTacToe.modes.single')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {isSinglePlayer ? (
        <div className="space-y-4">
          <Card
            className="[--ui-surface-default:var(--ui-surface-muted)]"
            style={{ marginBlock: 0 }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-ui-text-muted">
                  <Bot
                    aria-hidden="true"
                    focusable="false"
                    className="h-3.5 w-3.5 text-ui-accent"
                  />
                  {t('ticTacToe.setup.difficultyLabel')}
                </span>
                <div
                  role="group"
                  aria-label={t('ticTacToe.setup.difficultyLabel')}
                  className="inline-flex rounded-full border border-ui-border bg-ui-surface p-0.5"
                >
                  {BOT_DIFFICULTIES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={game.difficulty === level}
                      onClick={() => game.setDifficulty(level)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none ${
                        game.difficulty === level
                          ? 'bg-ui-surface-muted text-ui-text shadow-xs ring-1 ring-ui-border'
                          : 'text-ui-text-muted hover:text-ui-text'
                      }`}
                    >
                      {t(`ticTacToe.difficulty.${level}`)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  aria-haspopup="dialog"
                  onClick={handleOpenProfileEditor}
                  className="min-h-9! px-3! py-1.5! text-xs!"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-black/15 dark:border-white/25"
                    style={{ backgroundColor: localPlayerColor }}
                  />
                  <UserPen aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                  {t('ticTacToe.board.editProfile')}
                </Button>

                <Button
                  variant="secondary"
                  aria-pressed={game.soundEnabled}
                  onClick={game.toggleSound}
                  className="min-h-9! px-3! py-1.5! text-xs!"
                >
                  {game.soundEnabled ? (
                    <Volume2 aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                  )}
                  {game.soundEnabled ? t('ticTacToe.setup.soundOn') : t('ticTacToe.setup.soundOff')}
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)] lg:gap-8">
            <GameBoard
              mode={game.mode}
              board={game.board}
              moveLog={game.moveLog}
              lastMove={game.lastMove}
              roundResetNonce={game.roundResetNonce}
              status={game.status}
              winResult={game.winResult}
              currentTurn={game.currentTurn}
              isBotTurn={game.isBotTurn}
              canUndo={game.canUndo}
              canStartNewRound={game.canStartNewRound}
              online={game.online}
              player1Name={game.player1DisplayName}
              player1Color={game.player1Config.color}
              player2Name={game.player2DisplayName}
              player2Color={game.player2Config.color}
              highlightedCellIndex={game.highlightedCellIndex}
              onSelectTile={game.selectTile}
              onUndoMove={game.undoMove}
              onNewRound={handleRequestNewRound}
            />

            <GameHistoryPanel
              mode={game.mode}
              status={game.status}
              player1Name={game.player1DisplayName}
              player1Color={game.player1Config.color}
              player2Name={game.player2DisplayName}
              player2Color={game.player2Config.color}
              moveLog={game.moveLog}
              matchHistory={game.matchHistory}
              scoreboard={game.scoreboard}
              onRewindToMove={game.rewindToMove}
              onHighlightCell={game.setHighlightedCellIndex}
              onClearMatchHistory={game.clearMatchHistory}
            />
          </div>
        </div>
      ) : hasBothPlayers ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              variant="secondary"
              onClick={handleRequestLeaveRoom}
              className="min-h-9! border-rose-500/35! bg-rose-500/10! px-3! py-1.5! text-xs! text-rose-700! hover:border-rose-500/55! hover:bg-rose-500/15! dark:text-rose-300!"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400"
              >
                <DoorOpen focusable="false" className="h-3.5! w-3.5!" strokeWidth={2.25} />
              </span>
              {t('ticTacToe.online.leaveRoom')}
            </Button>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)] lg:gap-8">
            <GameBoard
              mode={game.mode}
              board={game.board}
              moveLog={game.moveLog}
              lastMove={game.lastMove}
              roundResetNonce={game.roundResetNonce}
              status={game.status}
              winResult={game.winResult}
              currentTurn={game.currentTurn}
              isBotTurn={game.isBotTurn}
              canUndo={game.canUndo}
              canStartNewRound={game.canStartNewRound}
              online={game.online}
              player1Name={game.player1DisplayName}
              player1Color={game.player1Config.color}
              player2Name={game.player2DisplayName}
              player2Color={game.player2Config.color}
              highlightedCellIndex={game.highlightedCellIndex}
              onSelectTile={game.selectTile}
              onUndoMove={game.undoMove}
              onNewRound={handleRequestNewRound}
              onOpenProfileEditor={handleOpenProfileEditor}
            />

            <GameHistoryPanel
              mode={game.mode}
              status={game.status}
              player1Name={game.player1DisplayName}
              player1Color={game.player1Config.color}
              player2Name={game.player2DisplayName}
              player2Color={game.player2Config.color}
              moveLog={game.moveLog}
              matchHistory={game.matchHistory}
              scoreboard={game.scoreboard}
              onRewindToMove={game.rewindToMove}
              onHighlightCell={game.setHighlightedCellIndex}
              onClearMatchHistory={game.clearMatchHistory}
            />
          </div>
        </div>
      ) : isInRoom ? (
        <div className="mx-auto w-full max-w-xl">
          <OnlineWaitingRoom
            online={game.online}
            playerName={localPlayerName}
            playerColor={localPlayerColor}
            onLeaveRoom={handleRequestLeaveRoom}
            onReconnect={game.reconnectOnlineRoom}
            onChangeVisibility={game.setOnlineRoomVisibility}
            onOpenProfileEditor={handleOpenProfileEditor}
          />
        </div>
      ) : (
        <div className="mx-auto w-full max-w-xl space-y-4">
          <PlayerSetupPanel
            soundEnabled={game.soundEnabled}
            player1Config={game.player1Config}
            online={game.online}
            onPlayerNameChange={game.setPlayerName}
            onPlayerColorChange={game.setPlayerColor}
            onToggleSound={game.toggleSound}
            onCreateOnlineRoom={game.createOnlineRoom}
            onJoinOnlineRoom={game.joinOnlineRoom}
            onChangeOnlineRoomVisibility={game.setOnlineRoomVisibility}
            onClearOnlineError={game.clearOnlineError}
          />

          {game.online.isConfigured && game.online.invitedRoomCode === null && (
            <AvailableRoomsPanel
              rooms={game.availableRooms}
              status={game.lobbyStatus}
              onJoinRoom={game.joinOnlineRoom}
            />
          )}
        </div>
      )}

      <ConfirmActionDialog
        isOpen={isLeaveRoomDialogOpen}
        title={t('ticTacToe.dialogs.leaveRoom.title')}
        description={
          hasBothPlayers
            ? t('ticTacToe.dialogs.leaveRoom.activeDescription')
            : t('ticTacToe.dialogs.leaveRoom.waitingDescription', { code: game.online.roomCode })
        }
        confirmLabel={t('ticTacToe.dialogs.leaveRoom.confirm')}
        cancelLabel={t('ticTacToe.dialogs.leaveRoom.cancel')}
        closeLabel={t('ticTacToe.dialogs.closeLabel')}
        tone="danger"
        icon={<DoorOpen focusable="false" className="h-5 w-5" strokeWidth={2.25} />}
        confirmIcon={<DoorOpen aria-hidden="true" focusable="false" className="h-4 w-4" />}
        onConfirm={handleConfirmLeaveRoom}
        onCancel={handleDismissDialog}
      />

      <ConfirmActionDialog
        isOpen={isRestartRoundDialogOpen}
        title={t('ticTacToe.dialogs.restartRound.title')}
        description={t('ticTacToe.dialogs.restartRound.description')}
        confirmLabel={t('ticTacToe.dialogs.restartRound.confirm')}
        cancelLabel={t('ticTacToe.dialogs.restartRound.cancel')}
        closeLabel={t('ticTacToe.dialogs.closeLabel')}
        tone="neutral"
        icon={<RotateCcw focusable="false" className="h-5 w-5" strokeWidth={2.25} />}
        confirmIcon={<RotateCcw aria-hidden="true" focusable="false" className="h-4 w-4" />}
        onConfirm={handleConfirmRestartRound}
        onCancel={handleDismissDialog}
      />

      <PlayerProfileDialog
        isOpen={isEditProfileDialogOpen}
        name={localPlayerRawName}
        displayName={localPlayerName}
        placeholder={localPlayerPlaceholder}
        color={localPlayerColor}
        mark={localPlayerMark}
        description={
          isSinglePlayer ? t('ticTacToe.dialogs.editProfile.soloDescription') : undefined
        }
        onNameChange={handleChangeLocalName}
        onColorChange={handleChangeLocalColor}
        onClose={handleDismissDialog}
      />

      <TicTacToeTechStack />
    </section>
  );
}
