import type { HubState } from '#source/infrastructure/cloudflare';
import { HttpResponseStatus } from '#source/adapters/http/responses';

const CHANGED_MESSAGE = 'changed';

export class LiveHub {
  readonly #state: HubState;

  constructor(state: HubState) {
    this.#state = state;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') === 'websocket') {
      return this.#accept();
    }
    for (const socket of this.#state.getWebSockets()) {
      socket.send(CHANGED_MESSAGE);
    }
    return new Response(null, { status: HttpResponseStatus.EMPTY });
  }

  #accept(): Response {
    const [client, server] = Object.values(new WebSocketPair());
    if (client == null || server == null) {
      return new Response(null, { status: HttpResponseStatus.EMPTY });
    }
    this.#state.acceptWebSocket(server);
    const options: SocketResponseOptions = {
      status: HttpResponseStatus.SWITCHING_PROTOCOLS,
      webSocket: client,
    };
    return new Response(null, options);
  }
}

type SocketField = { readonly webSocket: WebSocket };

type SocketResponseOptions = ResponseInit & SocketField;
