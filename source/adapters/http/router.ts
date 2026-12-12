import type { Endpoint, HttpMethod } from '#source/contract/endpoints';

export function route<T>(endpoint: Endpoint<unknown, unknown, string>, handler: T): Route<T> {
  return { handler, method: endpoint.method, pattern: endpoint.path };
}

export function matchRoute<T>(
  routes: readonly Route<T>[],
  method: string,
  pathname: string,
): RouteMatch<T> | null {
  const parts = segments(pathname);
  for (const candidate of routes) {
    if (candidate.method !== method) {
      continue;
    }
    const parameters = matchPattern(segments(candidate.pattern), parts);
    if (parameters != null) {
      return { handler: candidate.handler, parameters };
    }
  }
  return null;
}

function matchPattern(
  pattern: readonly string[],
  parts: readonly string[],
): Record<string, string> | null {
  if (pattern.length !== parts.length) {
    return null;
  }
  const parameters: Record<string, string> = {};
  for (const [index, segment] of pattern.entries()) {
    const part = parts[index] ?? '';
    if (segment.startsWith(':')) {
      parameters[segment.slice(1)] = decodeURIComponent(part);
      continue;
    }
    if (segment !== part) {
      return null;
    }
  }
  return parameters;
}

function segments(pathname: string): string[] {
  return pathname.split('/').filter((segment) => segment.length > 0);
}

export type Route<T> = {
  readonly handler: T;
  readonly method: HttpMethod;
  readonly pattern: string;
};

export type RouteMatch<T> = {
  readonly handler: T;
  readonly parameters: Readonly<Record<string, string>>;
};
