import { EmDashWorker } from '@emdash-cms/cloudflare/worker';
import { METRICS_CRON, refreshMetrics } from './lib/github-metrics';

export default class PortfolioWorker extends EmDashWorker {
  override scheduled(controller: ScheduledController): void | Promise<void> {
    if (controller.cron !== METRICS_CRON) {
      return super.scheduled(controller);
    }
    const { SESSION, METRICS_GITHUB_TOKEN } = this.env;
    return refreshMetrics(SESSION, METRICS_GITHUB_TOKEN, controller.scheduledTime);
  }
}
