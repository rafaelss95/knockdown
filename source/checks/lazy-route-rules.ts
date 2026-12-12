import { sep } from 'node:path';

const ROUTER_FILE = `${sep}source${sep}client${sep}router.tsx`;
const eagerScreens = ['MissingScreen'] as const;
const elementPattern = /element=\{<(?<name>\w+)/gu;
const pathPattern = /\bpath="(?<path>[^"*]+)"/gu;

export function lazyRouteProblems(filePath: string, text: string): readonly string[] {
  if (!filePath.endsWith(ROUTER_FILE)) {
    return [];
  }
  const problems: string[] = [];
  for (const match of text.matchAll(elementPattern)) {
    const name = match.groups?.name ?? '';
    const isEager = eagerScreens.some((screen) => screen === name);
    if (isEager || text.includes(`const ${name} = lazy(`)) {
      continue;
    }
    problems.push(`${filePath} renders ${name} without lazy(); load every screen on demand`);
  }
  for (const match of text.matchAll(pathPattern)) {
    const path = match.groups?.path ?? '';
    if (text.includes(`path: '${path}'`)) {
      continue;
    }
    problems.push(
      `${filePath} loads ${path} with no skeleton of its own, so add it to routeSkeletons`,
    );
  }
  return problems;
}
