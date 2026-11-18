import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./actions', () => ({
  createSessionAction: vi.fn(),
  deleteSessionAction: vi.fn(),
  deleteDocumentAction: vi.fn(),
  analyseAction: vi.fn(),
  reviewAction: vi.fn(),
  approvalAction: vi.fn(),
  jobAction: vi.fn(),
}));

import { uploadDocument, fetchPagePreview, downloadExport, waitForJob } from './client';
import { jobAction } from './actions';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('private cloud file transport', () => {
  it('sends a PDF larger than Vercel’s request limit directly to Storage without session credentials', async () => {
    const file = new File(['%PDF-', new Uint8Array(5 * 1024 * 1024)], 'large.pdf', {
      type: 'application/pdf',
    });
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ documentId: 'doc', uploadUrl: 'https://storage.test/signed-upload' }),
      )
      .mockResolvedValueOnce(new Response('{}'))
      .mockResolvedValueOnce(
        Response.json({ documentId: 'doc', filename: file.name, size: file.size }),
      );
    vi.stubGlobal('fetch', fetcher);
    expect(await uploadDocument('session', 'private-token', file)).toMatchObject({
      documentId: 'doc',
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
    const [prepareUrl, prepareInit] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(prepareUrl).toContain('/sessions/session/documents');
    expect(new Headers(prepareInit.headers).get('authorization')).toBe('Bearer private-token');
    expect(JSON.parse(prepareInit.body as string)).toEqual({
      phase: 'prepare',
      filename: file.name,
      size: file.size,
    });
    const [storageUrl, storageInit] = fetcher.mock.calls[1] as [string, RequestInit];
    expect(storageUrl).toBe('https://storage.test/signed-upload');
    expect(storageInit.method).toBe('PUT');
    expect(storageInit.body).toBe(file);
    expect(new Headers(storageInit.headers).has('authorization')).toBe(false);
    const [, completeInit] = fetcher.mock.calls[2] as [string, RequestInit];
    expect(JSON.parse(completeInit.body as string)).toEqual({
      phase: 'complete',
      documentId: 'doc',
    });
  });

  it('does not finalize an unsuccessful direct upload', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ documentId: 'doc', uploadUrl: 'https://storage.test/upload' }),
      )
      .mockResolvedValueOnce(new Response('quota', { status: 413 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(
      uploadDocument('session', 'token', new File(['%PDF-test'], 'sample.pdf')),
    ).rejects.toMatchObject({ status: 413 });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('authorizes a preview locally and fetches its private URL without forwarding the bearer', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ url: 'https://storage.test/preview?signature=temporary' }),
      )
      .mockResolvedValueOnce(new Response('png', { headers: { 'Content-Type': 'image/png' } }));
    vi.stubGlobal('fetch', fetcher);
    expect((await fetchPagePreview('session', 'token', 1)).type).toBe('image/png');
    expect(fetcher.mock.calls[0][1]).toMatchObject({ headers: { Authorization: 'Bearer token' } });
    expect(fetcher.mock.calls[1][1]).toEqual({
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  });

  it('checks the current export before requesting a signed download', async () => {
    vi.mocked(jobAction).mockResolvedValueOnce({
      ok: false,
      status: 409,
      error: 'This export was superseded.',
    });
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(downloadExport('session', 'token', 'job')).rejects.toMatchObject({ status: 409 });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('aborts waitForJob polling immediately when the AbortSignal fires', async () => {
    vi.mocked(jobAction).mockResolvedValue({
      ok: true,
      data: { jobId: 'job', status: 'queued' },
    });
    const controller = new AbortController();
    const pending = waitForJob('session', 'token', 'job', undefined, controller.signal);
    await Promise.resolve();
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('forwards AbortSignal to private preview requests when provided', async () => {
    const controller = new AbortController();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ url: 'https://storage.test/preview?signature=temporary' }),
      )
      .mockResolvedValueOnce(new Response('png', { headers: { 'Content-Type': 'image/png' } }));
    vi.stubGlobal('fetch', fetcher);

    await fetchPagePreview('session', 'token', 2, controller.signal);

    expect(fetcher.mock.calls[0][1]).toMatchObject({ signal: controller.signal });
    expect(fetcher.mock.calls[1][1]).toMatchObject({ signal: controller.signal });
  });
});
