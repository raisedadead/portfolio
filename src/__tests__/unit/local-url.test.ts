import { describe, expect, it } from 'vite-plus/test';
import { isLocalUrl } from '@/lib/local-url';

describe('isLocalUrl', () => {
  it.each([
    'http://localhost:8787/blog',
    'http://127.0.0.1/',
    'http://[::1]:8787/',
    'http://portfolio-e2e.localhost:1355/'
  ])('matches %s', (url) => {
    expect(isLocalUrl(url)).toBe(true);
  });

  it.each(['https://mrugesh.dev/', 'https://localhost.example.com/', 'not a url', undefined])('rejects %s', (url) => {
    expect(isLocalUrl(url)).toBe(false);
  });
});
