import { defineCollection } from 'astro:content';
import { feedLoader } from '@ascorbic/feed-loader';
import { withLocalCovers } from './lib/feed-covers';

const freecodecamp = defineCollection({
  loader: withLocalCovers(
    feedLoader({
      url: 'https://www.freecodecamp.org/news/author/mrugesh/rss/'
    })
  )
});

export const collections = { freecodecamp };
