import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import config from '../../../cloudflare.config';
import { METRICS_CRON } from '@/lib/github-metrics';

const repoRoot = path.resolve(import.meta.dirname, '../../..');
const productionConfig = config({ isPreview: false, mode: undefined });
const worker = productionConfig.worker;
const previewWorker = config({ isPreview: true, mode: undefined }).worker;
const astroConfig = readFileSync(path.join(repoRoot, 'astro.config.mjs'), 'utf8');

describe('Cloudflare configuration — existing Worker identity', () => {
  it('keeps existing remote secrets on upload and takes variables only from this config', () => {
    expect(worker.unsafe?.metadata?.keep_bindings).toEqual(['secret_text', 'secret_key']);
  });

  it('preserves the Worker, account, custom domain and URL visibility', () => {
    expect({
      name: worker.name,
      accountId: productionConfig.accountId,
      domains: worker.domains,
      workersDev: worker.workersDev,
      previewUrls: worker.previewUrls
    }).toEqual({
      name: 'portfolio',
      accountId: 'dee584c21793767c25eee4cebc062726',
      domains: ['mrugesh.dev'],
      workersDev: false,
      previewUrls: true
    });
  });
});

describe('Cloudflare configuration — scheduled work', () => {
  it('runs EmDash every minute and the GitHub numbers once a day in production', () => {
    expect(worker.entrypoint).toBe('./src/worker.ts');
    expect(worker.triggers).toEqual([
      { type: 'scheduled', schedule: '* * * * *' },
      { type: 'scheduled', schedule: METRICS_CRON }
    ]);
    expect(previewWorker.triggers).toBeUndefined();
  });
});

describe('Cloudflare configuration — route cache', () => {
  it('enables the Workers Cache that the Astro cache provider writes to', () => {
    expect(worker.cache).toEqual({ enabled: true });
    expect(astroConfig).toMatch(/provider: cacheCloudflare\(\)/);
  });

  it('sends every visitor the same HTML, with the edit button added in the browser', () => {
    expect(astroConfig).toMatch(/toolbar: 'client'/);
  });
});

describe('Cloudflare configuration — EmDash resources', () => {
  it('preserves the existing D1 database identity', () => {
    expect(worker.env.DB).toMatchObject({
      type: 'd1',
      name: 'emdash-db',
      id: 'c9986d13-d392-4839-bbb1-014afc131260'
    });
  });

  it('preserves the existing session namespace and media bucket', () => {
    expect(worker.env.SESSION).toMatchObject({ type: 'kv', id: '2e04f6b05af0486f9de09797027d5fc0' });
    expect(worker.env.MEDIA).toMatchObject({ type: 'r2', name: 'emdash-media' });
    expect(
      Object.entries(worker.env)
        .filter(([, binding]) => binding.type === 'kv')
        .map(([name]) => name)
    ).toEqual(['SESSION']);
    expect(
      Object.entries(worker.env)
        .filter(([, binding]) => binding.type === 'r2')
        .map(([name]) => name)
    ).toEqual(['MEDIA']);
  });

  it('keeps stateful bindings local in development', () => {
    for (const binding of [worker.env.DB, worker.env.SESSION, worker.env.MEDIA]) {
      expect(binding.dev?.remote).not.toBe(true);
    }
  });

  it('declares runtime encryption as a secret, not an embedded value', () => {
    expect(worker.env.EMDASH_ENCRYPTION_KEY).toEqual({ type: 'secret' });
  });

  it('keeps API and EmDash routes ahead of static assets', () => {
    expect(worker.env.ASSETS).toEqual({ type: 'assets' });
    expect(worker.assets?.runWorkerFirst).toEqual(['/api/*', '/_emdash/*']);
  });
});

describe('Cloudflare configuration — Worker Previews', () => {
  it('binds the shared staging data, never production', () => {
    expect(previewWorker.env.DB).toMatchObject({
      type: 'd1',
      name: 'emdash-db-preview',
      id: '994b3893-56cc-4dfd-abfe-4cb8a1381545'
    });
    expect(previewWorker.env.SESSION).toMatchObject({ type: 'kv', id: '6e1d014294854034bcf0f8e669c9c29a' });
    expect(previewWorker.env.MEDIA).toMatchObject({ type: 'r2', name: 'emdash-media-preview' });
  });

  it('leaves out settings a Preview upload rejects or must not claim', () => {
    expect(previewWorker.unsafe).toBeUndefined();
    expect(previewWorker.domains).toBeUndefined();
    expect(previewWorker.triggers).toBeUndefined();
  });

  it('keeps the Worker identity and the encryption secret', () => {
    expect(previewWorker.name).toBe('portfolio');
    expect(previewWorker.env.EMDASH_ENCRYPTION_KEY).toEqual({ type: 'secret' });
  });

  it('has no GitHub token, because only production has the cron that needs it', () => {
    expect(previewWorker.env.METRICS_GITHUB_TOKEN).toBeUndefined();
    expect(worker.env.METRICS_GITHUB_TOKEN).toEqual({ type: 'secret' });
  });
});

describe('Cloudflare configuration — compatibility flags', () => {
  it('has Node support and no flag that blocks D1 session queries', () => {
    for (const { compatibilityFlags } of [worker, previewWorker]) {
      expect(compatibilityFlags).toContain('nodejs_compat');
      expect(compatibilityFlags).not.toContain('global_fetch_strictly_public');
    }
  });
});
