import type { Duplex } from 'node:stream';
import type { Connect, PreviewServer } from 'vite';
import { createHash } from 'node:crypto';
import { text } from 'node:stream/consumers';
import { preview } from 'vite';
import { developmentAuthentication } from '#source/adapters/access/authentication';
import { handleRequest } from '#source/adapters/http/application-handler';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';
import { recordScreenData } from '#tests/screens/screen-data';
import { testPorts } from '#tests/support/ports';

const API_PREFIX = '/api/';
const DEFAULT_PORT = 4600;
const HANDSHAKE_SUFFIX = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const methodsWithoutBody: readonly string[] = ['GET', 'HEAD'];
const port = Number(process.argv.at(-1)) || DEFAULT_PORT;
const ports = { ...testPorts(), clock: () => new Date().toISOString() };
const { ownerEmail } = await recordScreenData(ports);
const environment = { authenticate: developmentAuthentication(ownerEmail), ports };

await preview({
  plugins: [{ configurePreviewServer: answerApi, name: 'screen-api' }],
  preview: { port, strictPort: true },
});

function answerApi(server: PreviewServer): void {
  server.middlewares.use((request, response, next) => {
    if (request.url?.startsWith(API_PREFIX) !== true) {
      next();
      return;
    }
    void webRequest(request)
      .then(async (webCall) => handleRequest(webCall, environment))
      .then(async (answer) => {
        response.writeHead(answer.status, Object.fromEntries(answer.headers));
        response.end(await answer.text());
      })
      .catch(next);
  });
  server.httpServer.on('upgrade', (request: Connect.IncomingMessage, socket: Duplex) => {
    if (request.url === LIVE_NOTIFICATIONS_PATH) {
      acceptSocket(request.headers['sec-websocket-key'] ?? '', socket);
    }
  });
}

async function webRequest(request: Connect.IncomingMessage): Promise<Request> {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    headers.set(name, String(value));
  }
  const method = request.method ?? 'GET';
  return new Request(new URL(request.url ?? '/', `http://localhost:${String(port)}`), {
    body: methodsWithoutBody.includes(method) ? null : await text(request),
    headers,
    method,
  });
}

function acceptSocket(key: string, socket: Duplex): void {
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
