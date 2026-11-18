import { useTranslation } from 'react-i18next';
import type { OnlineRoomTransport } from '../api/supabase-realtime';
import { useTicTacToeGame } from '../hooks/useTicTacToeGame';
import { GameBoard } from './GameBoard';
import { GameHistoryPanel } from './GameHistoryPanel';
import { PlayerSetupPanel } from './PlayerSetupPanel';

export interface TicTacToeGameProps {
  initialRoomCode?: string | null;
  onRoomCodeChange?: (roomCode: string | null) => void;
  onlineTransport?: OnlineRoomTransport;
}

/** Complete online Tic Tac Toe experience with Supabase Realtime rooms, effects, and history. */
export function TicTacToeGame({
  initialRoomCode,
  onRoomCodeChange,
  onlineTransport,
}: TicTacToeGameProps = {}) {
  const { t } = useTranslation();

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

      {isInRoom ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)] lg:gap-8">
          <div className="space-y-6">
            <PlayerSetupPanel
              soundEnabled={game.soundEnabled}
              player1Config={game.player1Config}
              player2Config={game.player2Config}
              player1DisplayName={game.player1DisplayName}
              player2DisplayName={game.player2DisplayName}
              online={game.online}
              onPlayerNameChange={game.setPlayerName}
              onPlayerColorChange={game.setPlayerColor}
              onToggleSound={game.toggleSound}
              onCreateOnlineRoom={game.createOnlineRoom}
              onJoinOnlineRoom={game.joinOnlineRoom}
              onLeaveOnlineRoom={game.leaveOnlineRoom}
            />

            <GameBoard
              mode={game.mode}
              board={game.board}
              moveLog={game.moveLog}
              lastMove={game.lastMove}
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
              onNewRound={game.startNewRound}
            />
          </div>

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
      ) : (
        <div className="mx-auto w-full max-w-xl">
          <PlayerSetupPanel
            soundEnabled={game.soundEnabled}
            player1Config={game.player1Config}
            player2Config={game.player2Config}
            player1DisplayName={game.player1DisplayName}
            player2DisplayName={game.player2DisplayName}
            online={game.online}
            onPlayerNameChange={game.setPlayerName}
            onPlayerColorChange={game.setPlayerColor}
            onToggleSound={game.toggleSound}
            onCreateOnlineRoom={game.createOnlineRoom}
            onJoinOnlineRoom={game.joinOnlineRoom}
            onLeaveOnlineRoom={game.leaveOnlineRoom}
          />
        </div>
      )}
    </section>
  );
}
