import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { METRICS_CRON, refreshMetrics } from '@/lib/github-metrics';
import PortfolioWorker from '@/worker';

const emdash = vi.hoisted(() => vi.fn());

vi.mock('@emdash-cms/cloudflare/worker', () => ({
  EmDashWorker: class {
    env: unknown;
    constructor(_ctx: unknown, env: unknown) {
      this.env = env;
    }
    scheduled(controller: unknown) {
      emdash(controller);
    }
  }
}));
vi.mock(import('@/lib/github-metrics'), async (original) => ({
  ...(await original()),
  refreshMetrics: vi.fn()
}));

const env = { SESSION: { name: 'kv' }, METRICS_GITHUB_TOKEN: 'token' };
const run = (cron: string) => {
  const controller = { cron, scheduledTime: 1234, noRetry() {} };
  // eslint-disable-next-line typescript/no-unsafe-type-assertion
  void new PortfolioWorker({} as ExecutionContext, env as never).scheduled(controller);
  return controller;
};

describe('scheduled work', () => {
  beforeEach(() => vi.clearAllMocks());

  it('leaves the cron of every minute to EmDash, which publishes the scheduled posts', () => {
    const controller = run('* * * * *');
    expect(emdash).toHaveBeenCalledExactlyOnceWith(controller);
    expect(refreshMetrics).not.toHaveBeenCalled();
  });

  it('gets the GitHub numbers on the daily cron', () => {
    run(METRICS_CRON);
    expect(refreshMetrics).toHaveBeenCalledExactlyOnceWith(env.SESSION, 'token', 1234);
    expect(emdash).not.toHaveBeenCalled();
  });
});
