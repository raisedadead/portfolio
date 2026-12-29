import { describe, expect, it } from 'vite-plus/test';
import { postData, siteData, toJsonLd } from '@/lib/structured-data';

describe('structured data', () => {
  it('cannot close the script element it is printed in', () => {
    const printed = toJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(printed).not.toContain('<');
    expect(JSON.parse(printed)).toEqual({ name: '</script><script>alert(1)</script>' });
  });

  it('links the site to its author', () => {
    const [site, person] = siteData()['@graph'];
    expect(site).toMatchObject({ '@type': 'WebSite', author: { '@id': person['@id'] } });
    expect(person).toMatchObject({ '@type': 'Person', name: 'Mrugesh Mohapatra' });
  });

  it('describes a post with absolute addresses', () => {
    expect(
      postData({
        title: 'A post',
        description: 'About it',
        path: '/blog/a-post',
        image: '/_emdash/a.webp',
        publishedAt: new Date('2025-01-02T00:00:00Z'),
        tags: ['Zsh']
      })
    ).toMatchObject({
      '@type': 'BlogPosting',
      headline: 'A post',
      url: 'https://mrugesh.dev/blog/a-post',
      image: 'https://mrugesh.dev/_emdash/a.webp',
      datePublished: '2025-01-02T00:00:00.000Z',
      keywords: 'Zsh'
    });
  });
});
