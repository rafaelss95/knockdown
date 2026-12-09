import type { Database } from "#source/adapters/database/database.ts";

export type Environment = {
  ACCESS_AUDIENCE?: string;
  ACCESS_TEAM_DOMAIN?: string;
  AUTHENTICATION_MODE?: string;
  DATABASE: Database;
  DEVELOPMENT_EMAIL?: string;
};

export type ExecutionContext = {
  waitUntil: (promise: Promise<unknown>) => void;
};

export type ScheduledController = {
  scheduledTime: number;
};
