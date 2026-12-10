import type { Database } from '#source/adapters/database/database.ts';
import type { EmailBinding } from '#source/adapters/email/notifier.ts';

export type Environment = {
  ACCESS_AUDIENCE?: string;
  ACCESS_TEAM_DOMAIN?: string;
  APPLICATION_URL?: string;
  AUTHENTICATION_MODE?: string;
  DATABASE: Database;
  DEVELOPMENT_EMAIL?: string;
  DIGEST_EMAIL?: EmailBinding;
  DIGEST_SENDER?: string;
};

export type ExecutionContext = {
  waitUntil: (promise: Promise<unknown>) => void;
};

export type ScheduledController = {
  scheduledTime: number;
};
