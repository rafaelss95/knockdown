import type { Ports } from '#source/application/ports.ts';
import { handleApiRequest } from '#source/adapters/http/api/api-handler.ts';

export async function handleRequest(
  request: Request,
  dependencies: Dependencies,
): Promise<Response> {
  const email = await dependencies.authenticate(request);
  return handleApiRequest(request, new URL(request.url), email, dependencies.ports);
}

export type Dependencies = {
  authenticate: (request: Request) => Promise<string | null>;
  ports: Ports;
};
