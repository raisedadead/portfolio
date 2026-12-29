const SITE = 'https://mrugesh.dev';
const AUTHOR = { '@id': `${SITE}/#person` };

type Post = {
  title: string;
  description: string;
  path: string;
  image?: string;
  publishedAt: Date;
  tags: Array<string>;
};

/** Prints JSON for a script element. The escape keeps a `</script>` in the data from closing it. */
export const toJsonLd = <Data>(data: Data): string => JSON.stringify(data).replaceAll('<', String.raw`\u003c`);

export const siteData = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: SITE, name: 'Mrugesh Mohapatra', author: AUTHOR },
    {
      '@type': 'Person',
      ...AUTHOR,
      name: 'Mrugesh Mohapatra',
      url: SITE,
      image: `${SITE}/images/og/home.jpg`,
      jobTitle: 'Principal Maintainer, Open Source & Infrastructure',
      worksFor: { '@type': 'Organization', name: 'freeCodeCamp.org', url: 'https://www.freecodecamp.org' },
      sameAs: [
        'https://github.com/raisedadead',
        'https://twitter.com/raisedadead',
        'https://linkedin.com/in/mrugeshm',
        'https://instagram.com/raisedadead',
        'https://peerlist.io/mrugesh',
        'https://www.freecodecamp.org/news/author/mrugesh/'
      ]
    }
  ]
});

export const postData = ({ title, description, path, image, publishedAt, tags }: Post) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: title,
  description,
  url: new URL(path, SITE).toString(),
  mainEntityOfPage: new URL(path, SITE).toString(),
  image: image && new URL(image, SITE).toString(),
  datePublished: publishedAt.toISOString(),
  keywords: tags.join(', ') || undefined,
  author: { '@type': 'Person', ...AUTHOR, name: 'Mrugesh Mohapatra', url: SITE }
});
