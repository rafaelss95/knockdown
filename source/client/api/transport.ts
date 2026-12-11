import type { Endpoint, PathParameters } from '#source/contract/endpoints.ts';
import { FormError } from '#source/client/forms.ts';
import { markSignedIn, markSignedOut } from '#source/client/session.ts';
import { ApiProblem } from '#source/contract/api.ts';
import { HttpMethod, pathOf } from '#source/contract/endpoints.ts';
import { carriedProblems } from '#source/contract/request-body.ts';

const UNAUTHORIZED_STATUS = 401;
const SIGN_IN_RELOAD_KEY = 'signInReloadAt';
const SIGN_IN_RELOAD_PAUSE_IN_MILLISECONDS = 30_000;

export class ApiCallError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(problems.join(', '));
    this.name = 'ApiCallError';
    this.problems = problems;
  }
}

export async function callApi<Body, Answer, Path extends string>(
  endpoint: Endpoint<Body, Answer, Path>,
  call: ApiCall<Body, Path>,
): Promise<Answer> {
  const path = pathOf(endpoint, call.parameters);
  const search = call.query?.toString() ?? '';
  const target = search.length === 0 ? path : `${path}?${search}`;
  if (endpoint.method === HttpMethod.GET) {
    return getJson<Answer>(target);
  }
  if (call.body instanceof Uint8Array) {
    checkBody(endpoint, call.body);
    return postBytes<Answer>(target, new Uint8Array(call.body));
  }
  const text = JSON.stringify(call.body ?? {});
  checkBody(endpoint, JSON.parse(text));
  return postJson<Answer>(target, text);
}

function checkBody<Body, Answer, Path extends string>(
  endpoint: Endpoint<Body, Answer, Path>,
  sent: unknown,
): void {
  try {
    endpoint.parse?.(sent);
  } catch (error) {
    throw new FormError(carriedProblems(error) ?? [ApiProblem.FAILED]);
  }
}

export function linkOf<Path extends string>(
  endpoint: Endpoint<null, unknown, Path>,
  parameters: PathParameters<Path>,
): string {
  return pathOf(endpoint, parameters);
}

async function getJson<T>(path: string): Promise<T> {
  return readResponse<T>(await send(path, { method: 'GET' }));
}

async function postJson<T>(path: string, text: string): Promise<T> {
  return readResponse<T>(
    await send(path, {
      body: text,
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    }),
  );
}

async function postBytes<T>(path: string, body: Uint8Array<ArrayBuffer>): Promise<T> {
  return readResponse<T>(
    await send(path, {
      body,
      headers: { 'Content-Type': 'application/gzip' },
      method: 'POST',
    }),
  );
}

export function problemsOf(error: unknown): readonly string[] {
  if (error instanceof ApiCallError || error instanceof FormError) {
    return error.problems;
  }
  return [ApiProblem.FAILED];
}

async function send(path: string, options: RequestInit): Promise<Response> {
  try {
    return await fetch(path, { ...options, credentials: 'same-origin', redirect: 'manual' });
  } catch {
    throw new ApiCallError([ApiProblem.FAILED]);
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  if (response.type === 'opaqueredirect' || response.status === UNAUTHORIZED_STATUS) {
    markSignedOut();
    reloadForSignIn();
    throw new ApiCallError([ApiProblem.SIGNED_OUT]);
  }
  markSignedIn();
  if (!response.ok) {
    throw new ApiCallError(problemsFrom(await bodyOf(response)));
  }
  const body: T = await response.json();
  return body;
}

function reloadForSignIn(): void {
  try {
    const reloadedAt = Number(window.sessionStorage.getItem(SIGN_IN_RELOAD_KEY) ?? 0);
    if (Date.now() - reloadedAt < SIGN_IN_RELOAD_PAUSE_IN_MILLISECONDS) {
      return;
    }
    window.sessionStorage.setItem(SIGN_IN_RELOAD_KEY, String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
}

async function bodyOf(response: Response): Promise<unknown> {
  try {
    const body: unknown = await response.json();
    return body;
  } catch {
    return null;
  }
}

function problemsFrom(body: unknown): readonly string[] {
  if (typeof body !== 'object' || body == null || !('problems' in body)) {
    return [ApiProblem.FAILED];
  }
  const { problems } = body;
  if (!Array.isArray(problems)) {
    return [ApiProblem.FAILED];
  }
  const texts = problems.filter((problem: unknown) => typeof problem === 'string');
  return texts.length === 0 ? [ApiProblem.FAILED] : texts;
}

type ApiCall<Body, Path extends string> = {
  body: Body;
  parameters: PathParameters<Path>;
  query?: URLSearchParams | undefined;
};
