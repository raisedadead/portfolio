import { describe, expect, it } from 'vite-plus/test';
import { curlBlocks, curlQuotes, straightenQuotes } from '@/lib/quotes';

const block = (...children: Array<{ text: string; marks?: Array<string> }>) => ({
  _type: 'block',
  children: children.map((child) => ({ _type: 'span', ...child }))
});
const texts = (blocks: ReturnType<typeof curlBlocks>) => blocks[0].children?.map((child) => child.text);

describe('curlQuotes', () => {
  it.each([
    ['the "Udyam" scheme', 'the “Udyam” scheme'],
    ['("the business")', '(“the business”)'],
    ['"Terms", "us"', '“Terms”, “us”'],
    ["it's the users' choice", 'it’s the users’ choice'],
    ["the 'any' type", 'the ‘any’ type'],
    ['a 14" screen', 'a 14″ screen'],
    ['version "14"', 'version “14”'],
    ['a—"quoted"', 'a—“quoted”'],
    ['already “fine” and it’s ok', 'already “fine” and it’s ok']
  ])('turns %s into %s', (text, curled) => {
    expect(curlQuotes(text)).toBe(curled);
  });
});

describe('curlBlocks', () => {
  it('keeps a pair together when a link or bold text splits it', () => {
    expect(
      texts(curlBlocks([block({ text: 'the "' }, { text: 'Udyam', marks: ['strong'] }, { text: '" scheme' })]))
    ).toEqual(['the “', 'Udyam', '” scheme']);
  });

  it('leaves code as it is', () => {
    expect(texts(curlBlocks([block({ text: 'run ' }, { text: 'echo "hi"', marks: ['code'] })]))).toEqual([
      'run ',
      'echo "hi"'
    ]);
    const code = { _type: 'code', code: 'echo "hi"' };
    expect(curlBlocks([code])).toEqual([code]);
  });
});

describe('straightenQuotes', () => {
  it('lets a search with typed quotes find curled text', () => {
    expect(straightenQuotes('it’s “here”')).toBe('it\'s "here"');
  });
});
