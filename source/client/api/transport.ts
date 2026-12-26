import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { AnswerPick, Endpoint, PathParameters } from '#source/contract/endpoints';
import { noop } from '#source/client/design-system/noop';
import { FormError } from '#source/client/forms';
import { markSignedIn, markSignedOut } from '#source/client/session';
import { answerFrom } from '#source/contract/answers';
import { ApiProblem } from '#source/contract/api-problem';
import { carriedProblems } from '#source/contract/carried-problems';
import { HttpMethod, pathOf } from '#source/contract/endpoints';

const UNAUTHORIZED_STATUS = 401;
const FIRST_FAILURE_STATUS = 400;
const SIGN_IN_RELOAD_KEY = 'signInReloadAt';
const SIGN_IN_RELOAD_PAUSE_IN_MILLISECONDS = 30_000;
const STARTED_READ_LIFETIME_IN_MILLISECONDS = 10_000;
const startedReads = new Map<string, Promise<Response>>();

export class ApiCallError extends Error {
  readonly problems: ReadonlyArray<string>;

  constructor(problems: ReadonlyArray<string>) {
    super(problems.join(', '));
    this.name = 'ApiCallError';
    this.problems = problems;
  }
}

export function startRead<T extends string>(
  endpoint: Endpoint<null, unknown, T>,
  call: ApiCall<null, T>,
): void {
  const target = targetOf(endpoint, call);
  const sent = send(target, { method: 'GET' });
  const forget = (): void => {
    if (startedReads.get(target) === sent) {
      startedReads.delete(target);
    }
  };
  startedReads.set(target, sent);
  forgetFailure(sent, forget).catch(reportError);
  setTimeout(forget, STARTED_READ_LIFETIME_IN_MILLISECONDS);
  import('#source/contract/answer-schemas').catch(reportError);
}

async function forgetFailure(sent: Promise<Response>, forget: () => void): Promise<void> {
  try {
    const response = await sent;
    if (response.status >= FIRST_FAILURE_STATUS) {
      forget();
    }
  } catch {
    forget();
  }
}

function targetOf<Body, Answer, Path extends string>(
  endpoint: Endpoint<Body, Answer, Path>,
  call: ApiCall<Body, Path>,
): string {
  const path = pathOf(endpoint, call.parameters);
  const search = String(call.query ?? '');
  return search.length === 0 ? path : `${path}?${search}`;
}

function sendRead(target: string): Promise<Response> {
  const started = startedReads.get(target);
  startedReads.delete(target);
  return started ?? send(target, { method: 'GET' });
}

export async function callApi<Body, Answer, Path extends string>(
  endpoint: Endpoint<Body, Answer, Path>,
  call: ApiCall<Body, Path>,
): Promise<Answer> {
  const target = targetOf(endpoint, call);
  const { answer } = endpoint;
  if (answer == null) {
    throw new ApiCallError([ApiProblem.FAILED]);
  }
  switch (endpoint.method) {
    case HttpMethod.GET:
      return readResponse(await sendRead(target), answer);
    case HttpMethod.POST:
      startedReads.clear();
      return readResponse(await postCall(endpoint, target, call.body), answer);
  }
}

async function postCall<Body, Answer, Path extends string>(
  endpoint: Endpoint<Body, Answer, Path>,
  target: string,
  body: Body,
): Promise<Response> {
  if (body instanceof Uint8Array) {
    await checkBody(endpoint, body);
    return send(target, {
      body: new Uint8Array(body),
      headers: { 'Content-Type': 'application/gzip' },
      method: 'POST',
    });
  }
  const text = JSON.stringify(body ?? {});
  await checkBody(endpoint, JSON.parse(text));
  return send(target, {
    body: text,
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
}

async function checkBody<Body, Answer, Path extends string>(
  endpoint: Endpoint<Body, Answer, Path>,
  sent: unknown,
): Promise<void> {
  const { request } = endpoint;
  if (request == null) {
    return;
  }
  const { requestParsers } = await import('#source/contract/request-parsers');
  try {
    request(requestParsers)(sent);
  } catch (error) {
    throw new FormError(carriedProblems(error) ?? [ApiProblem.FAILED]);
  }
}

export function linkOf<T extends string>(
  endpoint: Endpoint<null, unknown, T>,
  parameters: PathParameters<T>,
): string {
  return pathOf(endpoint, parameters);
}

export function problemsOf(error: unknown): ReadonlyArray<string> {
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

async function readResponse<T>(response: Response, answer: AnswerPick<T>): Promise<T> {
  if (response.type === 'opaqueredirect' || response.status === UNAUTHORIZED_STATUS) {
    if (reloadForSignIn()) {
      return new Promise<T>(noop);
    }
    markSignedOut();
    throw new ApiCallError([ApiProblem.SIGNED_OUT]);
  }
  markSignedIn();
  if (!response.ok) {
    throw new ApiCallError(problemsFrom(await bodyOf(response)));
  }
  const body: unknown = await response.json();
  const { answerSchemas } = await import('#source/contract/answer-schemas');
  try {
    return answerFrom(answer(answerSchemas), body);
  } catch (error) {
    throw new ApiCallError(carriedProblems(error) ?? [ApiProblem.FAILED]);
  }
}

function reloadForSignIn(): boolean {
  try {
    const reloadedAt = numberOrNull(sessionStorage.getItem(SIGN_IN_RELOAD_KEY)) ?? 0;
    if (Date.now() - reloadedAt < SIGN_IN_RELOAD_PAUSE_IN_MILLISECONDS) {
      return false;
    }
    sessionStorage.setItem(SIGN_IN_RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  location.reload();
  return true;
}

async function bodyOf(response: Response): Promise<unknown> {
  try {
    const body: unknown = await response.json();
    return body;
  } catch {
    return null;
  }
}

function problemsFrom(body: unknown): ReadonlyArray<string> {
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
