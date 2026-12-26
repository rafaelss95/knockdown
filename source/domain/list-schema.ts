import type {
  ArraySchema,
  GenericSchema,
  InferOutput,
  ReadonlyAction,
  SchemaWithPipe,
} from 'valibot';
import { array, pipe, readonly } from 'valibot';

export function listSchema<T extends GenericSchema>(item: T): ListSchema<T> {
  return pipe(array(item), readonly());
}

type ListSchema<T extends GenericSchema> = SchemaWithPipe<
  readonly [ArraySchema<T, undefined>, ReadonlyAction<InferOutput<T>[]>]
>;
