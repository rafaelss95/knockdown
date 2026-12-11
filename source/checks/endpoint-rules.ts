import { extname, sep } from 'node:path';

const SOURCE_FOLDER = `${sep}source${sep}`;
const CHECKS_FOLDER = `${sep}source${sep}checks${sep}`;
const CLIENT_FOLDER = `${sep}source${sep}client${sep}`;
const HTTP_FOLDER = `${sep}source${sep}adapters${sep}http${sep}`;
const ENDPOINTS_FILE = `${sep}source${sep}contract${sep}endpoints.ts`;
const TRANSPORT_FILE = `${sep}source${sep}client${sep}api${sep}transport.ts`;
const sourceExtensions = new Set(['.ts', '.tsx']);
const apiPathPattern = /['"`]\/api\/[a-z]/u;
const fetchPattern = /\bfetch\(/u;
const routePatternPattern = /\bpattern:\s*['"`]/u;

export function endpointProblems(filePath: string, text: string): readonly string[] {
  if (
    !sourceExtensions.has(extname(filePath)) ||
    !filePath.includes(SOURCE_FOLDER) ||
    filePath.includes(CHECKS_FOLDER)
  ) {
    return [];
  }
  const problems: string[] = [];
  if (!filePath.endsWith(ENDPOINTS_FILE) && apiPathPattern.test(text)) {
    problems.push(`${filePath} writes an API path, which belongs in source/contract/endpoints.ts`);
  }
  if (
    filePath.includes(CLIENT_FOLDER) &&
    !filePath.endsWith(TRANSPORT_FILE) &&
    fetchPattern.test(text)
  ) {
    problems.push(`${filePath} calls fetch instead of callApi`);
  }
  if (filePath.includes(HTTP_FOLDER) && routePatternPattern.test(text)) {
    problems.push(`${filePath} writes a route pattern instead of building it from an endpoint`);
  }
  return problems;
}
