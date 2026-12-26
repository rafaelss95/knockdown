import type { ServerResponse } from 'node:http';
import type { Connect, PreviewServer } from 'vite';
import { createHash } from 'node:crypto';
import { preview } from 'vite';
import { developmentAuthentication } from '#source/adapters/access/authentication';
import { logFailure } from '#source/adapters/failure-log';
import { handleRequest } from '#source/adapters/http/application-handler';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';
import { recordScreenData } from '#tests/screens/screen-data';
import { screenPorts } from '#tests/screens/screen-ports';

const API_PREFIX = '/api/';
const DEFAULT_PORT = 4600;
const HANDSHAKE_SUFFIX = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const methodsWithoutBody = new Set(['GET', 'HEAD']);
const PORT = Number(process.argv.at(-1)) || DEFAULT_PORT;
const ports = screenPorts();
const { ownerEmail } = await recordScreenData(ports);
const environment = { authenticate: developmentAuthentication(ownerEmail), ports };

await preview({
  plugins: [{ configurePreviewServer: answerApi, name: 'screen-api' }],
  preview: { port: PORT, strictPort: true },
});

function answerApi(server: PreviewServer): void {
  server.middlewares.use((request, response, next) => {
    if (request.url?.startsWith(API_PREFIX) !== true) {
      next();
      return;
    }
    const refuse = (reason: unknown): void => {
      logFailure(reason);
      response.writeHead(HttpResponseStatus.SERVER_ERROR).end();
    };
    sendAnswer(request, response).catch(refuse);
  });
  server.httpServer.on('upgrade', (request: Connect.IncomingMessage, socket: UpgradeSocket) => {
    if (request.url === LIVE_NOTIFICATIONS_PATH) {
      acceptSocket(request.headers['sec-websocket-key'] ?? '', socket);
    }
  });
}

async function sendAnswer(
  request: Connect.IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const answer = await handleRequest(await webRequest(request), environment);
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  response.end(await answer.text());
}

async function webRequest(request: Connect.IncomingMessage): Promise<Request> {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    headers.set(name, String(value));
  }
  const method = request.method ?? 'GET';
  return new Request(new URL(request.url ?? '/', `http://localhost:${String(PORT)}`), {
    body: methodsWithoutBody.has(method) ? null : await bodyText(request),
    headers,
    method,
  });
}

function acceptSocket(key: string, socket: UpgradeSocket): void {
  const answer = createHash('sha1').update(`${key}${HANDSHAKE_SUFFIX}`).digest('base64');
  socket.on('error', () => {
    socket.end();
  });
  socket.write(
    [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${answer}`,
      '\r\n',
    ].join('\r\n'),
  );
}

async function bodyText(request: AsyncIterable<Uint8Array>): Promise<string> {
  const parts: Uint8Array[] = [];
  for await (const part of request) {
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

type UpgradeSocket = {
  end: () => unknown;
  on: (event: 'error', listener: () => void) => unknown;
  write: (text: string) => unknown;
};
