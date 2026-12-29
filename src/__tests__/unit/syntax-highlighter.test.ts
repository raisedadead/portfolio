import { describe, expect, it, vi } from 'vite-plus/test';
import { highlightCode } from '@/lib/syntax-highlighter';

describe('highlightCode', () => {
  it.each([
    ['lang-javascript', 'const a = 1;', true, true],
    ['PowerShell', 'Get-Process -Name $env:x', true, true],
    ['pwsh', 'Get-Process -Name $env:x', true, true],
    ['ZSH', 'echo "hi"', true, false],
    ['console', '$ npm install', true, false],
    ['', 'plain words', false, false]
  ])('shows a block marked "%s" with its colours and line numbers', async (language, code, isColoured, isNumbered) => {
    const html = await highlightCode(code, language);
    expect(html).toContain('catppuccin-mocha');
    expect(new Set(html.match(/(?<=<span style="color:)#\w+/g)).size > 1).toBe(isColoured);
    expect(html.includes('data-line="1"')).toBe(isNumbered);
  });

  it.each(['fake-language', 'constructor'])('shows a block marked "%s" as plain, safe text', async (language) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = await highlightCode('<script>alert("x")</script>', language);
    expect(html).toContain('shiki-code-block');
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
