import type {
  Environment,
  ExecutionContext,
  ScheduledController,
} from '#source/infrastructure/cloudflare';
import { logFailureEvent } from '#source/adapters/failure-log';
import { handleRequest } from '#source/adapters/http/application-handler';
import {
  announceChange,
  announceToEveryone,
  isAnnounced,
  isLiveRequest,
  openLiveSocket,
} from '#source/adapters/http/live-socket';
import { runDailyJob } from '#source/application/funnel-automation';
import { dependencies } from '#source/infrastructure/composition';

export { LiveHub } from '#source/infrastructure/live-hub';

const worker = {
  fetch: async (
    request: Request,
    environment: Environment,
    context: ExecutionContext,
  ): Promise<Response> => {
    const built = dependencies(environment);
    if (isLiveRequest(request)) {
      return openLiveSocket(request, environment.LIVE, built);
    }
    const response = await handleRequest(request, built);
    if (response.ok && isAnnounced(request)) {
      context.waitUntil(announceChange(request, environment.LIVE, built));
    }
    return response;
  },
  scheduled: (
    _controller: ScheduledController,
    environment: Environment,
    context: ExecutionContext,
  ): Promise<void> => {
    context.waitUntil(runDay(environment, dependencies(environment)));
    return Promise.resolve();
  },
};

export default worker;

async function runDay(
  environment: Environment,
  built: ReturnType<typeof dependencies>,
): ReturnType<typeof runDailyJob> {
  const run = await runDailyJob(built.ports);
  for (const failure of run.failures) {
    logFailureEvent('daily-run-failed', failure);
  }
  await announceToEveryone(environment.LIVE, built);
  return run;
}
