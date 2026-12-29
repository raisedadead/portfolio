import type { EmdashPortableBlock, EmdashPortableSpan } from '@/lib/emdash-posts';

/* The body font draws a straight double quote like a closing one, so an opening quote faces the wrong way. */

const OPENS_AFTER = /[\s([{<“‘—–/]/;

const curler = () => {
  let before = ' ';
  let isOpen = false;
  const curl = (mark: string) => {
    const opens = OPENS_AFTER.test(before);
    if (mark === "'") {
      return opens ? '‘' : '’';
    }
    if (/\d/.test(before) && !isOpen) {
      return '″';
    }
    isOpen = opens;
    return opens ? '“' : '”';
  };
  return (text: string, isCode = false) =>
    Array.from(text, (character) => {
      const curled = !isCode && (character === '"' || character === "'") ? curl(character) : character;
      before = curled;
      return curled;
    }).join('');
};

export const curlQuotes = (text: string): string => curler()(text);

const isCode = (span: EmdashPortableSpan & { marks?: Array<string> }) => span.marks?.includes('code') ?? false;

/** Curls the quotes in the text of a post. One pair may cross links and bold text, and code stays as it is. */
export const curlBlocks = <T extends EmdashPortableBlock>(blocks: ReadonlyArray<T>): Array<T> =>
  blocks.map((block) => {
    if (!block.children) {
      return block;
    }
    const curl = curler();
    const children = block.children.map((span) =>
      span.text === undefined ? span : { ...span, text: curl(span.text, isCode(span)) }
    );
    return { ...block, children };
  });

export const straightenQuotes = (text: string): string => text.replaceAll(/[“”″]/g, '"').replaceAll(/[‘’]/g, "'");
