import type { Person, Ports } from '#source/application/ports';

export function parameter(context: ApiContext, name: string): string {
  return context.parameters[name] ?? '';
}

export type ApiContext = {
  readonly actor: Person;
  readonly parameters: Readonly<Record<string, string>>;
  readonly ports: Ports;
  readonly request: Request;
  readonly url: URL;
};

export type ApiHandler = (context: ApiContext) => Promise<Response>;
