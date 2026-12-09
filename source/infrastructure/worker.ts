import type {
  Environment,
  ExecutionContext,
  ScheduledController,
} from "#source/infrastructure/cloudflare.ts";
import { handleRequest } from "#source/adapters/http/application-handler.ts";
import { applicationShellRequest } from "#source/adapters/http/application-shell.ts";
import { runDailyJob } from "#source/application/board-automation.ts";
import { dependencies } from "#source/infrastructure/composition.ts";

const worker = {
  fetch: async (request: Request, environment: Environment): Promise<Response> => {
    const shellRequest = applicationShellRequest(request);
    if (shellRequest != null && environment.ASSETS != null) {
      return environment.ASSETS.fetch(shellRequest);
    }
    return handleRequest(request, dependencies(environment));
  },
  scheduled: async (
    _controller: ScheduledController,
    environment: Environment,
    context: ExecutionContext,
  ): Promise<void> => {
    context.waitUntil(runDailyJob(dependencies(environment).ports));
  },
};

export default worker;
