export type PlayerMark = 'X' | 'O';

export type CellValue = PlayerMark | null;

export type BoardState = readonly CellValue[];

export type GameMode = 'single' | 'multiplayer' | 'online';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export type GameStatus = 'playing' | 'won' | 'draw';

export type PlayerRole = 'player1' | 'player2';

export interface PlayerConfig {
  name: string;
  color: string;
}

export interface WinResult {
  winner: PlayerMark;
  line: readonly [number, number, number];
}

export interface MoveRecord {
  id: number;
  moveNumber: number;
  mark: PlayerMark;
  playerRole: PlayerRole;
  playerName: string;
  playerColor: string;
  cellIndex: number;
  cellCode: string;
  boardAfter: BoardState;
}

export interface MatchRecord {
  id: string;
  gameNumber: number;
  mode: GameMode;
  difficulty: BotDifficulty | null;
  player1Name: string;
  player1Color: string;
  player2Name: string;
  player2Color: string;
  winnerRole: PlayerRole | 'draw';
  winnerMark: PlayerMark | null;
  winnerName: string | null;
  totalMoves: number;
  playedAt: string;
}

export interface PersistedTicTacToeState {
  mode: GameMode;
  difficulty: BotDifficulty;
  soundEnabled: boolean;
  player1: PlayerConfig;
  player2: PlayerConfig;
  bot: PlayerConfig;
  matchHistory: readonly MatchRecord[];
}

export interface PendingGuestResult {
  matchId: string;
  evictedMatch?: MatchRecord;
}

export interface PersistedOnlineRoomSession {
  roomCode: string;
  rolePreference: OnlineRolePreference;
  visibility?: OnlineRoomVisibility;
  clientId: string;
  roundSeq: number;
  startingMark: PlayerMark;
  board: BoardState;
  moveLog: readonly MoveRecord[];
  matchHistory: readonly MatchRecord[];
  pendingGuestResult?: PendingGuestResult;
}

export type OnlineRolePreference = 'host' | 'guest';

export type OnlineRoomVisibility = 'public' | 'private';

export type OnlineLobbyStatus = 'idle' | 'connecting' | 'connected' | 'error';

export interface OnlineLobbyRoom {
  roomCode: string;
  hostClientId: string;
  hostName: string;
  hostColor: string;
  createdAt: number;
}

export type OnlineConnectionStatus = 'idle' | 'connecting' | 'waiting' | 'connected' | 'error';

export type OnlineConnectionErrorCode =
  | 'missing_config'
  | 'invalid_room_code'
  | 'room_not_found'
  | 'room_full'
  | 'channel_error'
  | 'timed_out'
  | 'disconnected';

export interface OnlineParticipant {
  clientId: string;
  rolePreference: OnlineRolePreference;
  joinedAt: number;
  name: string;
  color: string;
  startingMark?: PlayerMark;
}

export interface OnlineRoomState {
  isConfigured: boolean;
  roomCode: string | null;
  invitedRoomCode: string | null;
  visibility: OnlineRoomVisibility;
  status: OnlineConnectionStatus;
  errorCode: OnlineConnectionErrorCode | null;
  localSeat: PlayerRole | null;
  localClientId: string;
  hostParticipant: OnlineParticipant | null;
  guestParticipant: OnlineParticipant | null;
  roundSeq: number;
  startingMark: PlayerMark;
}
