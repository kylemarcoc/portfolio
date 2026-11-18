import 'server-only';
import { createClient } from '@supabase/supabase-js';

export function getPrivateStorageBaseUrl(): string | null {
  const configuredUrl = process.env.SUPABASE_URL?.trim();
  if (!configuredUrl || !/^https:\/\//i.test(configuredUrl)) return null;

  try {
    const baseUrl = new URL(configuredUrl.endsWith('/') ? configuredUrl : `${configuredUrl}/`);
    if (
      baseUrl.protocol !== 'https:' ||
      baseUrl.username ||
      baseUrl.password ||
      baseUrl.search ||
      baseUrl.hash
    ) {
      return null;
    }
    return new URL('storage/v1/', baseUrl).href;
  } catch {
    return null;
  }
}

export function getCloudClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Configure the sanitiser Supabase environment variables.');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}

export function getStorage() {
  return getCloudClient().storage.from('sanitiser-private');
}

export async function rpc<T>(operation: string, sessionId: string, input = {}) {
  const { data, error } = await getCloudClient().rpc('sanitiser_mutate', {
    operation,
    session_id: sessionId,
    input,
  });
  if (error) throw new Error('The sanitiser database request failed.');
  return data as T;
}
