import { vi } from 'vitest';
import { HttpMethod } from '#source/contract/endpoints';

export function answerCalls(call: ChosenCall, answer: () => Promise<Response>): void {
  const served = fetch;
  vi.stubGlobal('fetch', (input: string, options?: RequestInit) =>
    isChosen(call, input, options) ? answer() : served(input, options),
  );
}

function isChosen(call: ChosenCall, input: string, options?: RequestInit): boolean {
  const { method = HttpMethod.GET } = options ?? {};
  const chosenMethod: string = call.method;
  return chosenMethod === method && input.includes(call.path);
}

type ChosenCall = { method: HttpMethod; path: string };
