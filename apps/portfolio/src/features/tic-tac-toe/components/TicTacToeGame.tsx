import { useState } from 'react';
import { DoorOpen, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@portfolio/ui';
import type { OnlineRoomTransport } from '../api/supabase-realtime';
import { useTicTacToeGame } from '../hooks/useTicTacToeGame';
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
  | { kind: 'editProfile'; roomCode: string };

/** Complete online Tic Tac Toe experience with Supabase Realtime rooms, effects, and history. */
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

  const isInRoom = game.online.roomCode !== null;
  const hasBothPlayers =
    isInRoom &&
    game.online.status === 'connected' &&
    game.online.hostParticipant !== null &&
    game.online.guestParticipant !== null;

  const localPlayerName =
    game.online.localSeat === 'player2' ? game.player2DisplayName : game.player1DisplayName;
  const localPlayerRawName =
    game.online.localSeat === 'player2' ? game.player2Config.name : game.player1Config.name;
  const localPlayerPlaceholder =
    game.online.localSeat === 'player2'
      ? t('ticTacToe.defaults.player2')
      : t('ticTacToe.defaults.player1');
  const localPlayerColor =
    game.online.localSeat === 'player2' ? game.player2Config.color : game.player1Config.color;
  const localPlayerMark = game.online.localSeat === 'player2' ? 'O' : 'X';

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
    isInRoom &&
    game.online.status !== 'error' &&
    pendingDialog.roomCode === game.online.roomCode;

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
    if (game.status === 'playing' && game.online.roomCode !== null) {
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

      {hasBothPlayers ? (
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
        onNameChange={handleChangeLocalName}
        onColorChange={handleChangeLocalColor}
        onClose={handleDismissDialog}
      />

      <TicTacToeTechStack />
    </section>
  );
}
