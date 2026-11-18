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

const sessionId = '2e020ee6-75ba-4da3-9358-e868436475a9';
const documentId = '75a4cc7c-87bd-43c7-860d-d3ac2dbcd2b2';
const jobId = '3314c2eb-6dc8-4eb1-b30b-edec6c6a9103';
const token = 'test-session-token';
const sessionPath = `/portfolio/sanitiser/api/v1/sessions/${sessionId}`;
const storageBaseUrl = 'https://storage.test/storage/v1/';
const uploadUrl = `${storageBaseUrl}object/upload/sign/sanitiser-private/${sessionId}/${documentId}-source.pdf?token=signed%2Bupload`;
const previewUrl = `${storageBaseUrl}object/sign/sanitiser-private/${sessionId}/${documentId}-${jobId}-page-1.png?token=signed%2Bpreview`;
const exportUrl = `${storageBaseUrl}object/sign/sanitiser-private/${sessionId}/${documentId}-${jobId}-sanitised.pdf?token=signed%2Bexport&download=review%20copy.pdf`;
const apiPolicy = {
  mode: 'same-origin',
  credentials: 'same-origin',
  cache: 'no-store',
  referrerPolicy: 'no-referrer',
  redirect: 'error',
};
const storagePolicy = {
  cache: 'no-store',
  credentials: 'omit',
  referrerPolicy: 'no-referrer',
  redirect: 'error',
};
const invalidResponse = { status: 502, message: 'The file response was invalid. Please retry.' };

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
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ documentId, uploadUrl }))
      .mockResolvedValueOnce(new Response('{}'))
      .mockResolvedValueOnce(Response.json({ documentId, filename: file.name, size: file.size }));
    vi.stubGlobal('fetch', fetcher);
    expect(await uploadDocument(sessionId, token, file, storageBaseUrl)).toEqual({
      documentId,
      filename: file.name,
      size: file.size,
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      `${sessionPath}/documents/`,
      expect.objectContaining({
        ...apiPolicy,
        method: 'POST',
        body: JSON.stringify({ phase: 'prepare', filename: file.name, size: file.size }),
      }),
    );
    expect(fetcher).toHaveBeenNthCalledWith(2, uploadUrl, {
      ...storagePolicy,
      method: 'PUT',
      headers: { 'Content-Type': 'application/pdf' },
      body: file,
    });
    expect(fetcher).toHaveBeenNthCalledWith(
      3,
      `${sessionPath}/documents/`,
      expect.objectContaining({
        ...apiPolicy,
        method: 'POST',
        body: JSON.stringify({ phase: 'complete', documentId }),
      }),
    );
    for (const index of [0, 2]) {
      expect(new Headers(fetcher.mock.calls[index]?.[1]?.headers).get('authorization')).toBe(
        `Bearer ${token}`,
      );
    }
  });

  it('does not finalize an unsuccessful direct upload', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ documentId, uploadUrl }))
      .mockResolvedValueOnce(new Response('quota', { status: 413 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(
      uploadDocument(sessionId, token, new File(['%PDF-test'], 'sample.pdf'), storageBaseUrl),
    ).rejects.toMatchObject({ status: 413 });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it.each([
    { documentId, uploadUrl: uploadUrl.replace('storage.test', 'other.test') },
    { documentId, uploadUrl: uploadUrl.replace('object/upload/sign', 'object/sign') },
    { documentId, uploadUrl: uploadUrl.replace(sessionId, jobId) },
    { documentId: 'invalid', uploadUrl },
  ])('rejects an invalid upload reservation before sending PDF bytes', async (reservation) => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json(reservation));
    vi.stubGlobal('fetch', fetcher);
    await expect(
      uploadDocument(sessionId, token, new File(['%PDF-test'], 'sample.pdf'), storageBaseUrl),
    ).rejects.toMatchObject(invalidResponse);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('fails before making an upload reservation when trusted Storage is unavailable', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(
      uploadDocument(sessionId, token, new File(['%PDF-test'], 'sample.pdf'), null),
    ).rejects.toMatchObject({ status: 503, message: 'Private file storage is unavailable.' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('returns a safe error and skips finalization when Storage fetch rejects', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ documentId, uploadUrl }))
      .mockRejectedValueOnce(new TypeError(`Redirect refused for ${uploadUrl}`));
    vi.stubGlobal('fetch', fetcher);
    await expect(
      uploadDocument(sessionId, token, new File(['%PDF-test'], 'sample.pdf'), storageBaseUrl),
    ).rejects.toMatchObject({
      status: 503,
      message: 'The PDF could not be uploaded. Please retry.',
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('authorizes a preview locally and fetches its private URL without forwarding the bearer', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ url: previewUrl }))
      .mockResolvedValueOnce(new Response('png', { headers: { 'Content-Type': 'image/png' } }));
    vi.stubGlobal('fetch', fetcher);
    expect((await fetchPagePreview(sessionId, token, 1, storageBaseUrl)).type).toBe('image/png');
    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      `${sessionPath}/pages/1/`,
      expect.objectContaining(apiPolicy),
    );
    expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).get('authorization')).toBe(
      `Bearer ${token}`,
    );
    expect(fetcher).toHaveBeenNthCalledWith(2, previewUrl, storagePolicy);
  });

  it.each([
    ['an unexpected origin', previewUrl.replace('storage.test', 'other.test')],
    ['an unexpected port', previewUrl.replace('storage.test', 'storage.test:8443')],
    ['an unexpected scheme', previewUrl.replace('https:', 'http:')],
    ['a non-HTTP scheme', 'data:text/plain,signed'],
    ['an invalid URL', 'https://[invalid]/'],
    ['a relative URL', '/storage/v1/object/sign/sanitiser-private/document?token=signed'],
    ['embedded credentials', previewUrl.replace('storage.test', 'user:password@storage.test')],
    ['an unexpected path', previewUrl.replace('sanitiser-private', 'another-bucket')],
    ['a missing signature', previewUrl.split('?')[0]],
    ['a non-string URL', 123],
  ])('rejects a private preview URL with %s', async (_reason, url) => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ url }));
    vi.stubGlobal('fetch', fetcher);
    await expect(fetchPagePreview(sessionId, token, 1, storageBaseUrl)).rejects.toMatchObject(
      invalidResponse,
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid JSON at the private download boundary', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('invalid JSON'));
    vi.stubGlobal('fetch', fetcher);
    await expect(fetchPagePreview(sessionId, token, 1, storageBaseUrl)).rejects.toMatchObject(
      invalidResponse,
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('checks the current export before requesting a signed download', async () => {
    vi.mocked(jobAction).mockResolvedValueOnce({
      ok: false,
      status: 409,
      error: 'This export was superseded.',
    });
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(downloadExport(sessionId, token, jobId, storageBaseUrl)).rejects.toMatchObject({
      status: 409,
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('constructs the approved export route locally and preserves the signed download query', async () => {
    vi.mocked(jobAction).mockResolvedValueOnce({
      ok: true,
      data: { jobId, status: 'completed', downloadUrl: `${sessionPath}/export?jobId=${jobId}` },
    });
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ url: exportUrl }))
      .mockResolvedValueOnce(new Response('%PDF-test'));
    vi.stubGlobal('fetch', fetcher);

    const pdf = await downloadExport(sessionId, token, jobId, storageBaseUrl);
    expect(await pdf.text()).toBe('%PDF-test');
    expect(jobAction).toHaveBeenCalledWith({ sessionId, token, jobId });
    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      `${sessionPath}/export/?jobId=${jobId}`,
      expect.objectContaining(apiPolicy),
    );
    expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).get('authorization')).toBe(
      `Bearer ${token}`,
    );
    expect(fetcher).toHaveBeenNthCalledWith(2, exportUrl, storagePolicy);
  });

  it.each([
    ['another origin', `https://other.test${sessionPath}/export?jobId=${jobId}`],
    ['a network-relative URL', `//other.test${sessionPath}/export?jobId=${jobId}`],
    ['an unrelated app route', '/portfolio/storefront/'],
    ['a different job', `${sessionPath}/export?jobId=${documentId}`],
  ])(
    'rejects an export job destination pointing to %s before an authenticated fetch',
    async (_reason, downloadUrl) => {
      vi.mocked(jobAction).mockResolvedValueOnce({
        ok: true,
        data: { jobId, status: 'completed', downloadUrl },
      });
      const fetcher = vi.fn();
      vi.stubGlobal('fetch', fetcher);
      await expect(downloadExport(sessionId, token, jobId, storageBaseUrl)).rejects.toMatchObject(
        invalidResponse,
      );
      expect(fetcher).not.toHaveBeenCalled();
    },
  );

  it('rejects invalid session, job and page identifiers before requests', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(fetchPagePreview('invalid', token, 1, storageBaseUrl)).rejects.toMatchObject({
      status: 400,
    });
    await expect(fetchPagePreview(sessionId, token, 0, storageBaseUrl)).rejects.toMatchObject({
      status: 400,
    });
    await expect(downloadExport(sessionId, token, 'invalid', storageBaseUrl)).rejects.toMatchObject(
      {
        status: 400,
      },
    );
    expect(fetcher).not.toHaveBeenCalled();
    expect(jobAction).not.toHaveBeenCalled();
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
      .mockResolvedValueOnce(Response.json({ url: previewUrl }))
      .mockResolvedValueOnce(new Response('png', { headers: { 'Content-Type': 'image/png' } }));
    vi.stubGlobal('fetch', fetcher);

    await fetchPagePreview(sessionId, token, 1, storageBaseUrl, controller.signal);

    expect(fetcher.mock.calls[0][1]).toMatchObject({ signal: controller.signal });
    expect(fetcher.mock.calls[1][1]).toMatchObject({ signal: controller.signal });
  });
});
