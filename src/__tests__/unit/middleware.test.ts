import { captureException } from '@sentry/cloudflare';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { reportErrors } from '@/middleware';

vi.mock('@sentry/cloudflare', () => ({ captureException: vi.fn() }));

describe('error reporting middleware', () => {
  beforeEach(() => {
    vi.mocked(captureException).mockClear();
  });

  it('reports a render error and lets Astro handle it', async () => {
    const error = new Error('render failed');
    await expect(reportErrors(() => Promise.reject(error))).rejects.toBe(error);
    expect(captureException).toHaveBeenCalledExactlyOnceWith(error, expect.anything());
  });

  it('reports an error thrown while the page streams', async () => {
    const error = new Error('component failed');
    const body = new ReadableStream({
      pull: () => Promise.reject(error)
    });
    const response = await reportErrors(() =>
      Promise.resolve(new Response(body, { status: 201, headers: { 'content-type': 'text/html' } }))
    );

    expect(response.status).toBe(201);
    await expect(response.text()).rejects.toThrow('component failed');
    expect(captureException).toHaveBeenCalledExactlyOnceWith(error, expect.anything());
  });

  it('passes a response through unchanged', async () => {
    const response = new Response('ok');
    await expect(reportErrors(() => Promise.resolve(response))).resolves.toBe(response);
    expect(captureException).not.toHaveBeenCalled();
  });
});
