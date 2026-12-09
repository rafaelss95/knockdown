import { HttpMethod } from "#source/adapters/http/router.ts";

const APPLICATION_PATH = "/app/";

export function applicationShellRequest(request: Request): Request | null {
  const url = new URL(request.url);
  if (request.method !== HttpMethod.GET || !url.pathname.startsWith(APPLICATION_PATH)) {
    return null;
  }
  return new Request(new URL(APPLICATION_PATH, url), { headers: request.headers });
}
