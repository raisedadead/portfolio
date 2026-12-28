import seed from '../data/metrics.json';

/** Every day at 03:17 UTC. The Worker compares this text with the trigger, so `cloudflare.config.ts` must have the same. */
export const METRICS_CRON = '17 3 * * *';

const LOGIN = 'raisedadead';
const KEY = 'github-metrics';
const REFRESH_AFTER = 14 * 24 * 60 * 60 * 1000;

export interface Metrics {
  reviewedPullRequests: number;
  contributions: Record<string, number>;
}

export interface SavedMetrics extends Metrics {
  updatedAt: string;
}

/** The part of a KV namespace that the numbers need. */
interface Store {
  /** An older version of the site can have saved fewer numbers. */
  get(key: string, type: 'json'): Promise<Partial<SavedMetrics> | null>;
  put(key: string, value: string): Promise<void>;
}

interface GitHubAnswer {
  data?: {
    search: { issueCount: number };
    user: Record<string, { contributionCalendar: { totalContributions: number } }>;
  };
  errors?: Array<{ message: string }>;
}

/** The numbers for a page. A page never waits for GitHub: without saved numbers it shows the ones in the repo. */
export async function readMetrics(store: Store): Promise<Metrics> {
  try {
    // The numbers in the repo fill the gap when a new one is not saved yet.
    return { ...seed, ...(await store.get(KEY, 'json')) };
  } catch (error) {
    console.error('[metrics] KV cannot be read:', error);
    return seed;
  }
}

/**
 * Gets new numbers from GitHub when the saved ones are 14 days old. The cron calls it every day, so that a failed run
 * is repeated the next day. A failure throws, so that Cloudflare and Sentry show it, and the saved numbers stay.
 */
export async function refreshMetrics(store: Store, token: string | undefined, now: number): Promise<void> {
  if (!token) {
    throw new Error('METRICS_GITHUB_TOKEN is not set');
  }
  const saved = await store.get(KEY, 'json');
  if (saved?.updatedAt && now - Date.parse(saved.updatedAt) < REFRESH_AFTER) {
    return;
  }
  const last: Metrics = { ...seed, ...saved };
  const fresh = await askGitHub(token, new Date(now).getUTCFullYear());

  const pairs = [
    [fresh.reviewedPullRequests, last.reviewedPullRequests],
    ...Object.entries(fresh.contributions).map(([year, count]) => [count, last.contributions[year] ?? 0])
  ];
  // These numbers only grow, apart from a deleted repo here and there. The 20 leaves room for the first days of a year.
  if (!pairs.every(([next, before]) => Number.isInteger(next) && next >= before * 0.9 - 20)) {
    throw new Error(`GitHub gave numbers that cannot be right: ${JSON.stringify(fresh)}`);
  }

  const next: SavedMetrics = {
    updatedAt: new Date(now).toISOString(),
    reviewedPullRequests: fresh.reviewedPullRequests,
    contributions: { ...last.contributions, ...fresh.contributions }
  };
  await store.put(KEY, JSON.stringify(next));
}

async function askGitHub(token: string, thisYear: number): Promise<Metrics> {
  // The year before still gets late contributions.
  const years = [thisYear - 1, thisYear];
  const calendars = years.map(
    (year) =>
      `y${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`
  );
  const query = `{
    search(query: "is:pr is:public org:freeCodeCamp reviewed-by:${LOGIN} -author:${LOGIN}", type: ISSUE) { issueCount }
    user(login: "${LOGIN}") { ${calendars.join(' ')} }
  }`;
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    // GitHub refuses a request without a user agent.
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'portfolio' },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) {
    throw new Error(`GitHub answered with status ${response.status}`);
  }
  const { data, errors } = await response.json<GitHubAnswer>();
  if (!data || errors) {
    throw new Error(`GitHub could not answer the query: ${errors?.[0]?.message ?? 'no data'}`);
  }
  return {
    reviewedPullRequests: data.search.issueCount,
    contributions: Object.fromEntries(
      years.map((year) => [year, data.user[`y${year}`].contributionCalendar.totalContributions])
    )
  };
}
