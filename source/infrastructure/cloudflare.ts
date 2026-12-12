import type { Database } from '#source/adapters/database/database';
import type { EmailBinding } from '#source/adapters/email/notifier';
import type { HubNamespace } from '#source/adapters/http/live-socket';

export type Environment = {
  readonly ACCESS_AUDIENCE?: string;
  readonly ACCESS_TEAM_DOMAIN?: string;
  readonly APPLICATION_URL?: string;
  readonly AUTHENTICATION_MODE?: string;
  readonly DATABASE: Database;
  readonly DEVELOPMENT_EMAIL?: string;
  readonly DIGEST_EMAIL?: EmailBinding;
  readonly DIGEST_SENDER?: string;
  readonly LIVE?: HubNamespace;
};

export type HubState = {
  readonly acceptWebSocket: (socket: WebSocket) => void;
  readonly getWebSockets: () => readonly HubSocket[];
};

export type HubSocket = { readonly send: (message: string) => void };

export type ExecutionContext = { readonly waitUntil: (promise: Promise<unknown>) => void };

export type ScheduledController = { readonly scheduledTime: number };

declare global {
  class WebSocketPair {
    0: WebSocket;
    1: WebSocket;
  }
}
