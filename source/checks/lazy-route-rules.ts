import { sep } from 'node:path';

const ROUTER_FILE = `${sep}source${sep}client${sep}router.tsx`;
const eagerScreens = ['MissingScreen'] as const;
const elementPattern = /element=\{<(?<name>\w+)/gu;
const pathPattern = /\bpath="(?<name>[^"*]+)"/gu;

export function lazyRouteProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!filePath.endsWith(ROUTER_FILE)) {
    return [];
  }
  return [
    eagerScreenNames(text).map(
      (name) => `${filePath} renders ${name} without lazy(); load every screen on demand`,
    ),
    pathsWithoutShape(text).map(
      (path) => `${filePath} loads ${path} with no skeleton of its own, so add it to routeShapes`,
    ),
  ].flat();
}

function eagerScreenNames(text: string): ReadonlyArray<string> {
  return namesIn(text, elementPattern).filter(
    (name) =>
      !eagerScreens.some((screen) => screen === name) && !text.includes(`const ${name} = lazy(`),
  );
}

function pathsWithoutShape(text: string): ReadonlyArray<string> {
  return namesIn(text, pathPattern).filter((path) => !text.includes(`path: '${path}'`));
}

function namesIn(text: string, pattern: RegExp): ReadonlyArray<string> {
  return [...text.matchAll(pattern)].map((match) => match.groups?.name ?? '');
}
