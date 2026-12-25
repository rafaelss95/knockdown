import type { EnumValues, GenericSchema, InferOutput } from 'valibot';
import {
  array,
  boolean,
  enum_,
  fallback,
  maxLength,
  maxValue,
  minValue,
  nullish,
  number,
  pipe,
  safeInteger,
  safeParse,
  string,
  trim,
} from 'valibot';
import type { NumberKind, TextKind } from '#source/domain/field-limits';
import { ValidationError } from '#source/application/validation-error';
import {
  LimitProblem,
  MAXIMUM_LIST_LENGTH,
  numberLimits,
  textLimits,
} from '#source/domain/field-limits';

export const BODY_PROBLEM = 'request-body';

export function textField(kind: TextKind, problem: string = textLimits[kind].problem) {
  return pipe(
    nullish(string(BODY_PROBLEM), ''),
    trim(),
    maxLength(textLimits[kind].maximumLength, problem),
  );
}

export function numberField(
  kind: NumberKind,
  missing: string,
  problem: string = numberLimits[kind].problem,
) {
  const range = numberLimits[kind];
  return pipe(
    number(missing),
    safeInteger(BODY_PROBLEM),
    minValue(range.minimum, problem),
    maxValue(range.maximum, problem),
  );
}

export function optionalNumberField(
  kind: NumberKind,
  problem: string = numberLimits[kind].problem,
) {
  return nullish(numberField(kind, BODY_PROBLEM, problem), null);
}

export function defaultNumberField(
  kind: NumberKind,
  defaultValue: number,
  problem: string = numberLimits[kind].problem,
) {
  return nullish(numberField(kind, BODY_PROBLEM, problem), defaultValue);
}

export function enumField<Members extends EnumMembers>(members: Members, problem: string) {
  return enum_(members, problem);
}

export function optionalEnumField<Members extends EnumMembers>(members: Members) {
  return fallback(nullish(enum_(members), null), null);
}

export function defaultEnumField<Members extends EnumMembers>(
  members: Members,
  defaultValue: EnumValues<Members>,
) {
  return fallback(nullish(enum_(members), defaultValue), defaultValue);
}

export function checkField() {
  return nullish(boolean(BODY_PROBLEM), false);
}

export function listField<Item extends GenericSchema>(
  item: Item,
  problem: string = LimitProblem.LIST,
) {
  return pipe(nullish(array(item, BODY_PROBLEM), []), maxLength(MAXIMUM_LIST_LENGTH, problem));
}

export function requestReader<Schema extends GenericSchema, Request>(
  schema: Schema,
  finish: (fields: InferOutput<Schema>) => Request,
): RequestReader<Request> {
  const read = (value: unknown): Request => finish(fieldsFrom(schema, value));
  return Object.assign(read, { schema });
}

export function fieldsReader<Schema extends GenericSchema>(
  schema: Schema,
): RequestReader<InferOutput<Schema>> {
  return requestReader(schema, (fields) => fields);
}

function fieldsFrom<Schema extends GenericSchema>(
  schema: Schema,
  value: unknown,
): InferOutput<Schema> {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  const result = safeParse(
    schema,
    { ...absentFields(schema), ...value },
    { message: BODY_PROBLEM },
  );
  if (!result.success) {
    throw new ValidationError([...new Set(result.issues.map((issue) => issue.message))]);
  }
  return result.output;
}

function absentFields(schema: GenericSchema): Readonly<Record<string, null>> {
  if (!('entries' in schema) || typeof schema.entries !== 'object' || schema.entries == null) {
    return {};
  }
  return Object.fromEntries(Object.keys(schema.entries).map((name) => [name, null]));
}

type EnumMembers = Readonly<Record<string, string>>;

export type RequestReader<Request> = ((value: unknown) => Request) & SchemaCarrier;

type SchemaCarrier = { schema: GenericSchema };
