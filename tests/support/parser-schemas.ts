import type { GenericSchema } from 'valibot';
import type { requestParsers } from '#source/contract/request-parsers';

export function schemasOf(parser: RequestParser): ReadonlyArray<GenericSchema> {
  return 'schema' in parser ? [parser.schema] : [];
}

type RequestParser = (typeof requestParsers)[keyof typeof requestParsers];
