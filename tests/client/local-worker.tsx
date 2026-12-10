import { render } from '@solidjs/testing-library';
import { vi } from 'vitest';
import type { Ports } from '#source/application/ports.ts';
import {
  developmentAuthentication,
  refuseEveryone,
} from '#source/adapters/access/authentication.ts';
import { handleRequest } from '#source/adapters/http/application-handler.ts';
import { Application } from '#source/client/application.tsx';
import { testPorts } from '#tests/support/ports.ts';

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
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (input: string, options: RequestInit = {}) => {
    const url = new URL(input, ORIGIN);
    const headers = new Headers(options.headers);
    headers.set('Origin', ORIGIN);
    requests.push(`${options.method ?? 'GET'} ${url.pathname}${url.search}`);
    return handleRequest(new Request(url, { ...options, headers }), dependencies);
  });
  return { ports, requests };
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
  render(() => <Application />);
}

export type LocalWorker = {
  ports: Ports;
  requests: string[];
};
