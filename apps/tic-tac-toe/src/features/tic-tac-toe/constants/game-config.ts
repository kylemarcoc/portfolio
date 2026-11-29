export interface ColorPreset {
  id: 'teal' | 'cobalt' | 'violet' | 'rose' | 'amber' | 'cyan' | 'orange' | 'emerald';
  hex: string;
}

export const COLOR_PRESETS: readonly ColorPreset[] = [
  { id: 'teal', hex: '#0f766e' },
  { id: 'cobalt', hex: '#2563eb' },
  { id: 'violet', hex: '#7c3aed' },
  { id: 'rose', hex: '#e11d48' },
  { id: 'amber', hex: '#d97706' },
  { id: 'cyan', hex: '#0891b2' },
  { id: 'orange', hex: '#ea580c' },
  { id: 'emerald', hex: '#16a34a' },
] as const;

export const DEFAULT_PLAYER1_COLOR = '#0f766e';
export const DEFAULT_PLAYER2_COLOR = '#e11d48';
export const DEFAULT_BOT_COLOR = '#2563eb';

export const PLAYER_NAME_MAX_LENGTH = 24;
export const MAX_MATCH_HISTORY_ITEMS = 50;
export const BOT_MOVE_DELAY_MS = 340;

export const ONLINE_ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ONLINE_ROOM_CODE_LENGTH = 6;
export const ONLINE_ROOM_MIN_LENGTH = 4;
export const ONLINE_ROOM_MAX_LENGTH = 12;
export const ONLINE_CHANNEL_PREFIX = 'tic-tac-toe:room:';
export const ONLINE_LOBBY_CHANNEL = 'tic-tac-toe:lobby';
export const ONLINE_HOST_RECONNECT_GRACE_MS = 5000;
export const ONLINE_HOST_SNAPSHOT_TIMEOUT_MS = 5000;

export const TIC_TAC_TOE_STORAGE_KEY = 'portfolio-tic-tac-toe-state-v1';
export const TIC_TAC_TOE_SESSION_STORAGE_KEY = 'portfolio-tic-tac-toe-session-v1';

export const WINNING_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export const CELL_CODES = ['A1', 'B1', 'C1', 'A2', 'B2', 'C2', 'A3', 'B3', 'C3'] as const;

export interface WinLineCoordinates {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** SVG line endpoints in a 300x300 viewBox aligned with 3x3 cell centers. */
export const WIN_LINE_COORDINATES: Record<string, WinLineCoordinates> = {
  '0,1,2': { x1: 24, y1: 47, x2: 276, y2: 47 },
  '3,4,5': { x1: 24, y1: 150, x2: 276, y2: 150 },
  '6,7,8': { x1: 24, y1: 253, x2: 276, y2: 253 },
  '0,3,6': { x1: 47, y1: 24, x2: 47, y2: 276 },
  '1,4,7': { x1: 150, y1: 24, x2: 150, y2: 276 },
  '2,5,8': { x1: 253, y1: 24, x2: 253, y2: 276 },
  '0,4,8': { x1: 28, y1: 28, x2: 272, y2: 272 },
  '2,4,6': { x1: 272, y1: 28, x2: 28, y2: 272 },
};
