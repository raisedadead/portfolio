import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import seed from '@/data/metrics.json';
import { readMetrics, refreshMetrics } from '@/lib/github-metrics';
import type { SavedMetrics } from '@/lib/github-metrics';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2027, 0, 20, 3, 17);

const fakeStore = (content: Partial<SavedMetrics> | null = null) => {
  const get = vi.fn(async () => content);
  const put = vi.fn(async (_key: string, _value: string) => {});
  return { store: { get, put }, get, put };
};

const answer = (reviewed: number | null, years: Record<string, number>) =>
  Response.json({
    data: {
      search: { issueCount: reviewed },
      user: Object.fromEntries(
        Object.entries(years).map(([year, total]) => [
          `y${year}`,
          { contributionCalendar: { totalContributions: total } }
        ])
      )
    }
  });

const saved = {
  updatedAt: new Date(NOW - 14 * DAY).toISOString(),
  reviewedPullRequests: 5300,
  contributions: { ...seed.contributions, 2026: 10_600, 2027: 90 }
};

const github = vi.fn();

beforeEach(() => {
  github.mockReset().mockImplementation(async () => answer(5400, { 2026: 10_610, 2027: 310 }));
  vi.stubGlobal('fetch', github);
});
afterEach(() => vi.unstubAllGlobals());

describe('readMetrics', () => {
  it('gives the saved numbers', async () => {
    await expect(readMetrics(fakeStore(saved).store)).resolves.toEqual(saved);
  });

  it('gives the numbers from the repo before the first refresh, and when KV fails', async () => {
    await expect(readMetrics(fakeStore().store)).resolves.toEqual(seed);
    const broken = fakeStore();
    broken.get.mockRejectedValue(new Error('KV is down'));
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    await expect(readMetrics(broken.store)).resolves.toEqual(seed);
  });

  it('takes a number that the saved ones do not have yet from the repo', async () => {
    const { reviewedPullRequests: _, ...older } = saved;
    await expect(readMetrics(fakeStore(older).store)).resolves.toEqual({
      ...saved,
      reviewedPullRequests: seed.reviewedPullRequests
    });
  });

  it('never calls GitHub', async () => {
    await readMetrics(fakeStore().store);
    expect(github).not.toHaveBeenCalled();
  });
});

describe('refreshMetrics', () => {
  it('leaves GitHub alone until the saved numbers are 14 days old', async () => {
    const { store, put } = fakeStore({ ...saved, updatedAt: new Date(NOW - 13 * DAY).toISOString() });
    await refreshMetrics(store, 'token', NOW);
    expect(github).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });

  it('saves new numbers after 14 days and keeps the finished years', async () => {
    const { store, put } = fakeStore(saved);
    await refreshMetrics(store, 'token', NOW);
    expect(github).toHaveBeenCalledTimes(1);
    expect(JSON.parse(put.mock.calls[0][1])).toEqual({
      updatedAt: new Date(NOW).toISOString(),
      reviewedPullRequests: 5400,
      contributions: { ...seed.contributions, 2026: 10_610, 2027: 310 }
    });
  });

  it('fails loudly without a token', async () => {
    await expect(refreshMetrics(fakeStore(saved).store, undefined, NOW)).rejects.toThrow(/METRICS_GITHUB_TOKEN/);
    expect(github).not.toHaveBeenCalled();
  });

  it('fetches at once when nothing is saved', async () => {
    const { store, put } = fakeStore();
    await refreshMetrics(store, 'token', NOW);
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('can add a number that the saved ones do not have yet', async () => {
    const { reviewedPullRequests: _, ...older } = saved;
    const { store, put } = fakeStore(older);
    await refreshMetrics(store, 'token', NOW);
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('accepts a small number that falls a little', async () => {
    github.mockImplementation(async () => answer(5400, { 2026: 10_610, 2027: 2 }));
    const { store, put } = fakeStore({ ...saved, contributions: { ...saved.contributions, 2027: 3 } });
    await refreshMetrics(store, 'token', NOW);
    expect(put).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an HTTP error', () => new Response('Bad credentials', { status: 401 }), /401/],
    ['a GraphQL error', () => Response.json({ errors: [{ message: 'Something went wrong' }] }), /Something went wrong/],
    ['a missing number', () => answer(null, { 2026: 10_610, 2027: 310 }), /cannot be right/],
    ['a number that falls', () => answer(5400, { 2026: 40, 2027: 310 }), /cannot be right/]
  ])('keeps the last good numbers and fails loudly after %s', async (_name, reply, message) => {
    github.mockImplementation(async () => reply());
    const { store, put } = fakeStore(saved);
    await expect(refreshMetrics(store, 'token', NOW)).rejects.toThrow(message);
    expect(put).not.toHaveBeenCalled();
  });
});
