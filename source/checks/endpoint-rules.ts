import { sep } from 'node:path';
import { CLIENT_FOLDER, isTypeScriptSourceFile } from '#source/checks/file-kinds';

const SOURCE_FOLDER = `${sep}source${sep}`;
const CHECKS_FOLDER = `${sep}source${sep}checks${sep}`;
const HTTP_FOLDER = `${sep}source${sep}adapters${sep}http${sep}`;
const ENDPOINTS_FILE = `${sep}source${sep}contract${sep}endpoints.ts`;
const TRANSPORT_FILE = `${CLIENT_FOLDER}api${sep}transport.ts`;
const API_PATH_PATTERN = /['"`]\/api\/[a-z]/u;
const FETCH_PATTERN = /\bfetch\(/u;
const ROUTE_PATTERN_PATTERN = /\bpattern:\s*['"`]/u;

export function endpointProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (
    !isTypeScriptSourceFile(filePath) ||
    !filePath.includes(SOURCE_FOLDER) ||
    filePath.includes(CHECKS_FOLDER)
  ) {
    return [];
  }
  const problems: string[] = [];
  if (!filePath.endsWith(ENDPOINTS_FILE) && API_PATH_PATTERN.test(text)) {
    problems.push(`${filePath} writes an API path, which belongs in source/contract/endpoints.ts`);
  }
  if (isClientCaller(filePath) && FETCH_PATTERN.test(text)) {
    problems.push(`${filePath} calls fetch instead of callApi`);
  }
  if (filePath.includes(HTTP_FOLDER) && ROUTE_PATTERN_PATTERN.test(text)) {
    problems.push(`${filePath} writes a route pattern instead of building it from an endpoint`);
  }
  return problems;
}

function isClientCaller(filePath: string): boolean {
  return filePath.includes(CLIENT_FOLDER) && !filePath.endsWith(TRANSPORT_FILE);
}
