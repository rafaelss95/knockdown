import type { Endpoint, HttpMethod } from '#source/contract/endpoints';

export function route<T>(endpoint: Endpoint<unknown, unknown, string>, handler: T): Route<T> {
  return { handler, method: endpoint.method, pattern: endpoint.path };
}

export function matchRoute<T>(
  routes: ReadonlyArray<Route<T>>,
  method: HttpMethod | null,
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
  patternSegments: ReadonlyArray<string>,
  parts: ReadonlyArray<string>,
): Record<string, string> | null {
  if (patternSegments.length !== parts.length) {
    return null;
  }
  const parameters: Record<string, string> = {};
  for (const [index, segment] of patternSegments.entries()) {
    const part = parts[index] ?? '';
    if (segment.startsWith(':')) {
      const decoded = decodedSegment(part);
      if (decoded == null) {
        return null;
      }
      parameters[segment.slice(1)] = decoded;
      continue;
    }
    if (segment !== part) {
      return null;
    }
  }
  return parameters;
}

function segments(pathname: string): ReadonlyArray<string> {
  return pathname.split('/').filter((segment) => segment.length > 0);
}

function decodedSegment(part: string): string | null {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
}

export type Route<T> = { handler: T; method: HttpMethod; pattern: string };

export type RouteMatch<T> = { handler: T; parameters: Readonly<Record<string, string>> };
