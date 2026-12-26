import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';

export function parameter(context: ApiContext, name: string): string {
  return context.parameters[name] ?? '';
}

export type ApiContext = {
  actor: Person;
  parameters: Readonly<Record<string, string>>;
  ports: Ports;
  request: Request;
  url: URL;
};

export type ApiHandler = (context: ApiContext) => Promise<Response>;
