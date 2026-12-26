import type { Ports } from '#source/application/ports';
import { AccessKeysFetchError } from '#source/adapters/access/access-keys-fetch-error';
import { logFailureEvent } from '#source/adapters/failure-log';
import { handleApiRequest, outOfServiceResponse } from '#source/adapters/http/api/api-handler';

export async function handleRequest(
  request: Request,
  dependencies: Dependencies,
): Promise<Response> {
  try {
    const email = await dependencies.authenticate(request);
    return await handleApiRequest(request, new URL(request.url), email, dependencies.ports);
  } catch (error) {
    if (error instanceof AccessKeysFetchError) {
      logFailureEvent('access-keys-unavailable', { message: error.message });
      return outOfServiceResponse();
    }
    throw error;
  }
}

export type Dependencies = {
  authenticate: (request: Request) => Promise<string | null>;
  ports: Ports;
};
