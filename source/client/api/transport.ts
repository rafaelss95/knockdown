import { FormError } from "#source/client/forms.ts";
import { ApiProblem } from "#source/contract/api.ts";

const UNAUTHORIZED_STATUS = 401;

export class ApiCallError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(problems.join(", "));
    this.name = "ApiCallError";
    this.problems = problems;
  }
}

export async function getJson<T>(path: string): Promise<T> {
  return readResponse<T>(await send(path, { method: "GET" }));
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  return readResponse<T>(
    await send(path, {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method: "POST",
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
    return await fetch(path, { ...options, credentials: "same-origin", redirect: "manual" });
  } catch {
    throw new ApiCallError([ApiProblem.FAILED]);
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  if (response.type === "opaqueredirect" || response.status === UNAUTHORIZED_STATUS) {
    window.location.reload();
    throw new ApiCallError([ApiProblem.SIGNED_OUT]);
  }
  if (!response.ok) {
    throw new ApiCallError(problemsFrom(await bodyOf(response)));
  }
  const body: T = await response.json();
  return body;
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
  if (typeof body !== "object" || body == null || !("problems" in body)) {
    return [ApiProblem.FAILED];
  }
  const { problems } = body;
  if (!Array.isArray(problems)) {
    return [ApiProblem.FAILED];
  }
  const texts = problems.filter((problem: unknown) => typeof problem === "string");
  return texts.length === 0 ? [ApiProblem.FAILED] : texts;
}
