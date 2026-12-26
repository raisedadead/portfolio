import react from '@astrojs/react';
import { defineConfig, envField, fontProviders } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';

import tailwindcss from '@tailwindcss/vite';
import sentry from '@sentry/astro';
import emdash from 'emdash/astro';
import { d1, r2 } from '@emdash-cms/cloudflare';

// EmDash purges these tags on publish. `maxAge` plus `swr` limits how long a page stays stale if a purge fails.
// https://docs.emdashcms.com/deployment/route-caching/
const cachedPosts = { maxAge: 3600, swr: 600, tags: ['posts', 'emdash:taxonomy:tag', 'all'] };

export default defineConfig({
  site: 'https://mrugesh.dev',

  // EmDash requires server output: https://docs.emdashcms.com/existing-project/
  output: 'server',

  prefetch: true,

  server: { port: 8787 },

  cache: { provider: cacheCloudflare() },

  routeRules: {
    '/': cachedPosts,
    '/blog': cachedPosts,
    '/blog/[slug]': cachedPosts,
    '/blog/tags': cachedPosts,
    '/blog/tags/[tag]': cachedPosts,
    '/sitemap.xml': cachedPosts
  },

  env: {
    schema: {
      PUBLIC_SENTRY_DSN: envField.string({ context: 'client', access: 'public', optional: true, url: true }),
      PUBLIC_SENTRY_ENVIRONMENT: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_SENTRY_RELEASE: envField.string({ context: 'client', access: 'public', optional: true })
    }
  },

  adapter: cloudflare({
    imageService: 'compile',
    persistState: { path: process.env.PORTFOLIO_E2E_STATE_DIR ?? '.cloudflare/state' }
  }),

  integrations: [
    // Sentry MUST be first to wrap other integrations
    sentry({
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      sourcemaps: {
        disable: !process.env.SENTRY_AUTH_TOKEN,
        rewriteSources: (source) => {
          return source.replace(/^.*\/dist\//, '~/dist/');
        }
      },
      release: {
        name: process.env.PUBLIC_SENTRY_RELEASE || 'dev'
      },
      autoInstrumentation: {
        requestHandler: false // Disabled for Cloudflare Workers
      }
    }),
    react(),
    emdash({
      // https://docs.emdashcms.com/deployment/database/#read-replicas
      database: d1({ binding: 'DB', session: 'auto', coalesce: true }),
      storage: r2({ binding: 'MEDIA' }),
      // Cached pages are the same for everyone, so a script adds the edit button for editors.
      toolbar: 'client'
    })
  ],

  vite: {
    optimizeDeps: {
      // astro/app/manifest is a virtual-module entry that the dev-time SSR dep
      // optimizer drops mid-run ("The file does not exist at .../deps_ssr/server-*.js"),
      // which kills astro dev and with it the e2e seeding step. Excluding it keeps
      // it out of the optimized deps directory.
      exclude: ['astro/app/manifest']
    },
    resolve: {
      // Use react-dom/server.edge instead of react-dom/server.browser for React 19.
      // Without this, MessageChannel from node:worker_threads needs to be polyfilled.
      alias: import.meta.env.PROD
        ? {
            'react-dom/server': 'react-dom/server.edge'
          }
        : undefined
    },

    define: {
      __SENTRY_DEBUG__: false
    },

    plugins: [tailwindcss()]
  },

  build: {
    inlineStylesheets: 'auto'
  },

  image: {
    // EmDash media streams from /_emdash/api/media/file/* under the same
    // origin (`mrugesh.dev`). The freeCodeCamp covers render via raw
    // <img> tags from the RSS feed, so they do not need an entry here —
    // `image.remotePatterns` only governs Astro's <Image> component,
    // not bare <img> elements.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'mrugesh.dev'
      }
    ]
  },

  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Bangers',
      cssVariable: '--font-bangers',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: []
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Space Grotesk',
      cssVariable: '--font-space-grotesk',
      weights: ['300 700'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: []
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Comic Neue',
      cssVariable: '--font-comic-neue',
      weights: [700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: []
    },
    {
      provider: fontProviders.fontsource(),
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains-mono',
      weights: ['100 800'],
      styles: ['normal', 'italic'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: []
    }
  ]
});
