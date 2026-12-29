export interface CoverImage {
  url: string;
  /** The same cover in smaller sizes. */
  srcSet?: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface Tag {
  name: string;
  slug: string;
}

export type PostSource = 'local' | 'freecodecamp';

/** What the helpers for tags need of a post. */
export interface PostWithTags {
  id: string;
  data: {
    tags: Array<Tag>;
  };
}

/** A post in a list, without its body. */
export interface LightweightPost {
  id: string;
  data: {
    slug: string;
    title: string;
    brief: string;
    coverImage?: CoverImage;
    tags: Array<Tag>;
    publishedAt: Date;
    readingTime: number;
    source: PostSource;
    externalUrl?: string;
  };
}

/** The search needs no cover, and the grid shows no excerpt. Both go to the browser, so each gets only what it reads. */
export interface SearchPost {
  id: string;
  data: Pick<LightweightPost['data'], 'slug' | 'title' | 'brief' | 'tags' | 'source' | 'externalUrl'>;
}

export interface GridPost {
  id: string;
  data: Omit<LightweightPost['data'], 'brief'>;
}
