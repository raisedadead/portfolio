import { captureException } from '@sentry/cloudflare';
import type { MiddlewareHandler, MiddlewareNext } from 'astro';

function report(error: unknown): void {
  captureException(error, { mechanism: { type: 'auto.middleware.astro', handled: false } });
}

function reportStreamErrors(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
        } else {
          controller.enqueue(value);
        }
      } catch (error) {
        report(error);
        controller.error(error);
      }
    },
    cancel: (reason) => reader.cancel(reason)
  });
}

// Astro turns a render error into a 500 page, so the Sentry wrapper around the Worker never sees it.
// The `@sentry/astro` middleware also reports it, but it writes a trace ID into the HTML, which the route cache would share.
export async function reportErrors(next: MiddlewareNext): Promise<Response> {
  try {
    const response = await next();
    const body: ReadableStream<Uint8Array> | null = response.body;
    // Astro renders components while the body streams, after `next()` returns.
    if (!body || !response.headers.get('content-type')?.startsWith('text/html')) {
      return response;
    }
    return new Response(reportStreamErrors(body), response);
  } catch (error) {
    report(error);
    throw error;
  }
}

export const onRequest: MiddlewareHandler = (_context, next) => reportErrors(next);
