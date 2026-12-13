import type {
  Environment,
  ExecutionContext,
  ScheduledController,
} from '#source/infrastructure/cloudflare';
import { handleRequest } from '#source/adapters/http/application-handler';
import {
  announceChange,
  announceToEveryone,
  isLiveRequest,
  openLiveSocket,
} from '#source/adapters/http/live-socket';
import { runDailyJob } from '#source/application/funnel-automation';
import { dependencies } from '#source/infrastructure/composition';

export { LiveHub } from '#source/infrastructure/live-hub';

const CHANGING_METHOD = 'POST';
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
    if (request.method === CHANGING_METHOD && response.ok) {
      context.waitUntil(announceChange(request, environment.LIVE, built));
    }
    return response;
  },
  scheduled: async (
    _controller: ScheduledController,
    environment: Environment,
    context: ExecutionContext,
  ): Promise<void> => {
    const built = dependencies(environment);
    context.waitUntil(
      runDailyJob(built.ports).then(async (result) => {
        for (const failure of result.failures) {
          console.error(JSON.stringify({ event: 'daily-run-failed', ...failure }));
        }
        await announceToEveryone(environment.LIVE, built);
        return result;
      }),
    );
  },
};

export default worker;
