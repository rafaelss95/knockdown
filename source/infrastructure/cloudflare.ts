import type { Database } from '#source/adapters/database/database';
import type { EmailBinding } from '#source/adapters/email/notifier';
import type { HubNamespace } from '#source/adapters/http/live-socket';

declare global {
  class WebSocketPair {
    0: WebSocket;
    1: WebSocket;
  }
}

export type Environment = {
  ACCESS_ADMINISTRATORS?: string;
  ACCESS_AUDIENCE?: string;
  ACCESS_TEAM_DOMAIN?: string;
  APPLICATION_URL?: string;
  AUTHENTICATION_MODE?: string;
  DATABASE: Database;
  DEVELOPMENT_EMAIL?: string;
  DIGEST_EMAIL?: EmailBinding;
  DIGEST_SENDER?: string;
  LIVE?: HubNamespace;
};

export type ExecutionContext = { waitUntil: (promise: Promise<unknown>) => void };

export type HubSocket = { send: (message: string) => void };

export type HubState = {
  acceptWebSocket: (socket: WebSocket) => void;
  getWebSockets: () => ReadonlyArray<HubSocket>;
};

export type ScheduledController = { scheduledTime: number };
