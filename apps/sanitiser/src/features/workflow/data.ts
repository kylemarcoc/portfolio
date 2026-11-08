import 'server-only';

import { randomBytes, randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { getSqliteClient } from '../../server/db';

import { hashToken, verifyToken } from '../../server/auth';

export const SESSION_TTL_MS = 60 * 60 * 1000;
export const MAX_PDF_BYTES = 20 * 1024 * 1024;

import { jsonError } from '../../lib/utils';
import type { Mode, SessionRow, DocumentRow } from './types';

let database: DatabaseSync | undefined;

export function getDataDirectory() {
  return resolve(
    /* turbopackIgnore: true */ process.env.SANITISER_DATA_DIR || join(process.cwd(), '.private'),
  );
}

export function getDatabasePath() {
  return join(getDataDirectory(), 'sanitiser.sqlite');
}

function expireSessions(db: DatabaseSync) {
  const expired = db.prepare('SELECT id FROM sessions WHERE expires_at < ?').all(Date.now()) as {
    id: string;
  }[];
  for (const session of expired) {
    rmSync(join(getDataDirectory(), 'files', session.id), { recursive: true, force: true });
    db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
  }
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
}

export function getDatabase() {
  if (database) {
    expireSessions(database);
    return database;
  }

  const db = getSqliteClient(getDatabasePath());
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('anonymisation', 'redaction')),
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      document_id TEXT,
      review_json TEXT NOT NULL DEFAULT '{}',
      revision INTEGER NOT NULL DEFAULT 0,
      approved_revision INTEGER
    );
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      size INTEGER NOT NULL,
      source_path TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('analysis', 'export')),
      status TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
      input_json TEXT NOT NULL,
      result_json TEXT,
      error TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS jobs_session_created ON jobs(session_id, created_at DESC);
  `);
  expireSessions(db);
  database = db;
  return db;
}

export function createSession(mode: Mode) {
  const id = randomUUID();
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  getDatabase()
    .prepare(
      'INSERT INTO sessions (id, token_hash, mode, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(id, hashToken(token), mode, now, now + SESSION_TTL_MS);
  return { id, token, mode, expiresAt: now + SESSION_TTL_MS };
}

export function purgeSessionFiles(sessionId: string) {
  const base = resolve(getDataDirectory(), 'files');
  const target = resolve(base, sessionId);
  if (dirname(target) === base) rmSync(target, { recursive: true, force: true });
}

export function safeFilename(value: string) {
  const cleaned = value
    .normalize('NFKC')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 100);
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned || 'document'}.pdf`;
}

export function newId() {
  return randomUUID();
}
export function getSessionDocument(session: SessionRow): DocumentRow | Response {
  if (!session.document_id) return jsonError('Upload a PDF before continuing.', 409);
  const document = getDatabase()
    .prepare('SELECT * FROM documents WHERE id = ? AND session_id = ?')
    .get(session.document_id, session.id) as DocumentRow | undefined;
  return (
    document ?? jsonError('The uploaded PDF is no longer available. Start a new session.', 410)
  );
}

export function getAuthorizedSession(request: Request, sessionId: string) {
  const token = request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{32,})$/)?.[1];
  if (!token) return null;

  const db = getDatabase();
  const row = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as
    SessionRow | undefined;
  if (!row || row.expires_at < Date.now()) return null;
  if (!verifyToken(token, row.token_hash)) {
    return null;
  }

  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?').run(expiresAt, sessionId);
  return { ...row, expires_at: expiresAt };
}

export function requireSession(request: Request, sessionId: string): SessionRow | Response {
  const session = getAuthorizedSession(request, sessionId);
  return session ?? jsonError('Session expired. Start a new session to continue.', 401);
}
