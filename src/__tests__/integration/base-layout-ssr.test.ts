import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vite-plus/test';

it('wraps no page in a React island, which would blank it', () => {
  for (const layout of ['base-layout', 'main-layout']) {
    const source = readFileSync(path.join(process.cwd(), `src/layouts/${layout}.astro`), 'utf8');
    const pageSlot = source.lastIndexOf('<slot />');
    expect(pageSlot, layout).toBeGreaterThan(0);
    expect(source.slice(0, pageSlot), layout).not.toMatch(/\bclient:\w+/);
  }
});
