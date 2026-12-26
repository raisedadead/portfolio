import { init } from '@sentry/astro';
import { PUBLIC_SENTRY_RELEASE } from 'astro:env/client';
import { isLocalUrl } from './src/lib/local-url';

// The Sentry integration imports this file into the Worker and wraps the default export.
// `process.env` holds the text bindings from `cloudflare.config.ts`.
if (import.meta.env.PROD && process.env.PUBLIC_SENTRY_DSN) {
  init({
    dsn: process.env.PUBLIC_SENTRY_DSN,
    environment: process.env.PUBLIC_SENTRY_ENVIRONMENT,
    release: PUBLIC_SENTRY_RELEASE || 'dev',
    // Admin requests carry credentials and drafts, so send errors without request data.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false
    },
    // EmDash logs can name a user.
    beforeBreadcrumb: (breadcrumb) => (breadcrumb.category === 'console' ? null : breadcrumb),
    beforeSend: (event) => (isLocalUrl(event.request?.url) ? null : event)
  });
}
