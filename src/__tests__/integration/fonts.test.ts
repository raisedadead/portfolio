import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vite-plus/test';

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8');

it('declares each font of the style sheet in the config and in the layout', () => {
  const fonts = [...read('src/styles/global.css').matchAll(/--font-\w+:\s*var\((--font-[\w-]+)\),/g)].map(
    ([, name]) => name
  );
  expect(fonts).toHaveLength(4);
  for (const font of fonts) {
    expect(read('astro.config.mjs')).toContain(`cssVariable: '${font}'`);
    expect(read('src/layouts/base-layout.astro')).toContain(`<Font cssVariable="${font}"`);
  }
});
