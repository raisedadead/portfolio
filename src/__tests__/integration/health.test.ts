import type { APIContext } from 'astro';
import { expect, it } from 'vite-plus/test';
import { GET } from '../../pages/api/health';

it('tells an uptime monitor that the Worker lives, and is never cached', async () => {
  // eslint-disable-next-line typescript/no-unsafe-type-assertion
  const response = await GET({} as APIContext);
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ status: 'healthy', timestamp: expect.stringMatching(/^\d{4}-.*Z$/) });
});
