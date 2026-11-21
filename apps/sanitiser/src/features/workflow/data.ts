import 'server-only';
import { randomBytes, randomUUID } from 'node:crypto';
import { getCloudClient, getStorage, rpc } from '../../server/db';
import { hashToken, verifyToken } from '../../server/auth';
import { jsonError } from '../../lib/http-responses';
import { sessionSchema } from './schemas';
import type { Mode, SessionRow, DocumentRow, JobRow } from './types';

export const SESSION_TTL_MS = 60 * 60 * 1000;
export const MAX_PDF_BYTES = 20 * 1024 * 1024;

export async function createSession(mode: Mode) {
  const id = randomUUID();
  const token = randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const { error } = await getCloudClient()
    .from('sanitiser_sessions')
    .insert({
      id,
      token_hash: hashToken(token),
      mode,
      created_at: Date.now(),
      expires_at: expiresAt,
    });
  if (error) throw new Error('A session could not be created.');
  return { id, token, mode, expiresAt };
}

export function safeFilename(value: string) {
  const cleaned = value
    .normalize('NFKC')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 100);
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned || 'document'}.pdf`;
}

export async function getSessionDocument(session: SessionRow): Promise<DocumentRow | Response> {
  if (!session.document_id) return jsonError('Upload a PDF before continuing.', 409);
  const { data, error } = await getCloudClient()
    .from('sanitiser_documents')
    .select('*')
    .eq('id', session.document_id)
    .eq('session_id', session.id)
    .maybeSingle();
  if (error) throw new Error('The document could not be loaded.');
  return (data as DocumentRow) ?? jsonError('The uploaded PDF is no longer available.', 410);
}

export async function requireSession(
  request: Request,
  sessionId: string,
): Promise<SessionRow | Response> {
  const token = request.headers
    .get('authorization')
    ?.match(/^Bearer ([A-Za-z0-9_-]{32,128})$/)?.[1];
  if (token && sessionSchema.shape.sessionId.safeParse(sessionId).success) {
    const { data, error } = await getCloudClient()
      .from('sanitiser_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();
    if (error) throw new Error('The session could not be loaded.');
    const row = data as SessionRow | null;
    if (row && row.expires_at > Date.now() && verifyToken(token, row.token_hash)) {
      const touched = await rpc<boolean>('touch', row.id);
      if (touched === true) return { ...row, expires_at: Date.now() + SESSION_TTL_MS };
    }
  }
  return jsonError('Session expired. Start a new session to continue.', 401);
}

export async function reloadSession(sessionId: string): Promise<SessionRow | null> {
  const { data, error } = await getCloudClient()
    .from('sanitiser_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle();
  if (error) throw new Error('The session could not be loaded.');
  const row = data as SessionRow | null;
  return row && row.expires_at > Date.now() ? row : null;
}

export async function getJob(sessionId: string, jobId: string) {
  const { data, error } = await getCloudClient()
    .from('sanitiser_jobs')
    .select('*')
    .eq('id', jobId)
    .eq('session_id', sessionId)
    .maybeSingle();
  if (error) throw new Error('The PDF job could not be loaded.');
  return data as JobRow | null;
}

export async function latestAnalysis(sessionId: string, documentId: string | null) {
  if (!documentId) return null;
  const { data, error } = await getCloudClient()
    .from('sanitiser_jobs')
    .select('*')
    .eq('session_id', sessionId)
    .eq('document_id', documentId)
    .eq('kind', 'analysis')
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error('The analysis could not be loaded.');
  return data as JobRow | null;
}

// Objects use flat names beneath a session, including abandoned signed uploads.
export async function purgeSessionFiles(sessionId: string) {
  const storage = getStorage();
  while (true) {
    const { data, error } = await storage.list(sessionId, { limit: 100 });
    if (error) throw new Error('Private files could not be listed for deletion.');
    if (!data.length) return;
    const removed = await storage.remove(data.map((file) => `${sessionId}/${file.name}`));
    if (removed.error) throw new Error('Private files could not be deleted.');
  }
}

export async function cleanupExpiredSessions() {
  let cursor: string | undefined;
  let firstError: unknown = null;
  while (true) {
    let query = getCloudClient()
      .from('sanitiser_sessions')
      .select('id, expires_at, token_hash, document_id')
      .lt('expires_at', Date.now())
      .order('id')
      .limit(100);
    if (cursor) query = query.gt('id', cursor);
    const { data, error } = await query;
    if (error) throw new Error('Expired sessions could not be loaded.');
    for (const session of data as Array<{
      id: string;
      expires_at: number;
      token_hash: string;
      document_id: string | null;
    }>) {
      try {
        if (session.token_hash !== '' || session.document_id !== null) {
          await rpc('purge_expired', session.id);
        }
        await purgeSessionFiles(session.id);
        // Retain tombstones until signed upload grants and in-flight jobs expire.
        if (session.expires_at < Date.now() - 3 * SESSION_TTL_MS) {
          const deleted = await getCloudClient()
            .from('sanitiser_sessions')
            .delete()
            .eq('id', session.id)
            .lt('expires_at', Date.now() - 3 * SESSION_TTL_MS);
          if (deleted.error) throw new Error('Expired session records could not be deleted.');
        }
      } catch (err) {
        if (!firstError) firstError = err;
      }
    }
    if (data.length < 100) {
      if (firstError) throw firstError;
      return;
    }
    cursor = data[data.length - 1].id;
  }
}
