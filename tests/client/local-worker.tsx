import { render } from '@testing-library/react';
import { vi } from 'vitest';
import type { Ports } from '#source/application/ports';
import { developmentAuthentication, refuseEveryone } from '#source/adapters/access/authentication';
import { handleRequest } from '#source/adapters/http/application-handler';
import { Application } from '#source/client/application';
import { testPorts } from '#tests/support/ports';

const ORIGIN = 'http://localhost';
const OWNER_EMAIL = 'owner@example.test';

export function serveLocalWorker(
  ports: Ports = testPorts(),
  email: string | null = OWNER_EMAIL,
): LocalWorker {
  const dependencies = {
    authenticate: email == null ? refuseEveryone() : developmentAuthentication(email),
    ports,
  };
  const answers: Promise<Response>[] = [];
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (input: string, options: RequestInit = {}) => {
    const url = new URL(input, ORIGIN);
    const headers = new Headers(options.headers);
    headers.set('Origin', ORIGIN);
    requests.push(`${options.method ?? 'GET'} ${url.pathname}${url.search}`);
    const answer = handleRequest(new Request(url, { ...options, headers }), dependencies);
    answers.push(answer);
    return answer;
  });
  return { answered: async () => Promise.all(answers), ports, requests };
}

export function holdCalls(isHeld: (path: string, options?: RequestInit) => boolean): () => void {
  const workerFetch = globalThis.fetch;
  const gate = Promise.withResolvers<null>();
  vi.stubGlobal('fetch', async (path: string, options?: RequestInit) => {
    if (isHeld(path, options)) {
      await gate.promise;
    }
    return workerFetch(path, options);
  });
  return () => {
    gate.resolve(null);
  };
}

export function appBar(): HTMLElement {
  const bar = document.querySelector('.app-bar');
  if (!(bar instanceof HTMLElement)) {
    throw new TypeError('The app bar is not on the page.');
  }
  return bar;
}

export function openApplication(path: string): void {
  window.history.pushState({}, '', path);
  render(<Application />);
}

export type LocalWorker = {
  answered: () => Promise<readonly Response[]>;
  ports: Ports;
  requests: string[];
};
