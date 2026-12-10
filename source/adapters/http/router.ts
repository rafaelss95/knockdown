export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
}

export function matchRoute<T>(
  routes: readonly Route<T>[],
  method: string,
  pathname: string,
): RouteMatch<T> | null {
  const parts = segments(pathname);
  for (const route of routes) {
    if (route.method !== method) {
      continue;
    }
    const parameters = matchPattern(segments(route.pattern), parts);
    if (parameters != null) {
      return { handler: route.handler, parameters };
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
  handler: T;
  method: HttpMethod;
  pattern: string;
};

export type RouteMatch<T> = {
  handler: T;
  parameters: Readonly<Record<string, string>>;
};
