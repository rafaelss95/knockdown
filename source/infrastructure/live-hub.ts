import type { HubState } from '#source/infrastructure/cloudflare';
import { HttpResponseStatus } from '#source/adapters/http/responses';

const CHANGED_MESSAGE = 'changed';

export class LiveHub {
  readonly #state: HubState;

  constructor(state: HubState) {
    this.#state = state;
  }

  fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') === 'websocket') {
      return Promise.resolve(this.#accept());
    }
    for (const socket of this.#state.getWebSockets()) {
      try {
        socket.send(CHANGED_MESSAGE);
      } catch {
        continue;
      }
    }
    return Promise.resolve(new Response(null, { status: HttpResponseStatus.EMPTY }));
  }

  #accept(): Response {
    const { 0: client, 1: server } = new WebSocketPair();
    this.#state.acceptWebSocket(server);
    const options: SocketResponseOptions = {
      status: HttpResponseStatus.SWITCHING_PROTOCOLS,
      webSocket: client,
    };
    return new Response(null, options);
  }
}

type SocketField = { webSocket: WebSocket };

type SocketResponseOptions = ResponseInit & SocketField;
