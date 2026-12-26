import type { ErrorMessage, InferOutput, ObjectEntries, ObjectIssue, ObjectSchema } from 'valibot';
import { email, maxLength, minLength, nullish, object, pipe, string, trim } from 'valibot';
import { UnlimitedFieldError } from '#source/contract/unlimited-field-error';
import { memberNamed } from '#source/domain/enum-member';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { GroupSettingsProblem, MAXIMUM_GROUP_NAME_LENGTH } from '#source/domain/group';

const EMAIL_PROBLEM = 'email';
const EMPTY_TEXT = '';
const MINIMUM_TEXT_LENGTH = 1;

export enum FieldKind {
  EMAIL = 'email',
  TEXT = 'text',
}

enum CheckType {
  EMAIL = 'email',
  MAXIMUM_LENGTH = 'max_length',
  MINIMUM_LENGTH = 'min_length',
}

const textSchema = nullish(string(), EMPTY_TEXT);
export const groupNameForm = object({
  name: pipe(
    textSchema,
    trim(),
    minLength(MINIMUM_TEXT_LENGTH, GroupSettingsProblem.NAME),
    maxLength(MAXIMUM_GROUP_NAME_LENGTH, GroupSettingsProblem.NAME),
  ),
});
export const memberForm = object({
  email: pipe(
    textSchema,
    trim(),
    minLength(MINIMUM_TEXT_LENGTH, EMAIL_PROBLEM),
    maxLength(textLimits[TextKind.EMAIL].maximumLength, EMAIL_PROBLEM),
    email(EMAIL_PROBLEM),
  ),
});

export function formFields(form: FormSchema): ReadonlyArray<FormField> {
  return Object.entries(form.entries).map(([name, entry]) => {
    const checks = checksOf(entry);
    return {
      isRequired: checks.some(
        (check) =>
          check.type === CheckType.MINIMUM_LENGTH &&
          typeof check.requirement === 'number' &&
          check.requirement >= MINIMUM_TEXT_LENGTH,
      ),
      kind: checks.some((check) => check.type === CheckType.EMAIL)
        ? FieldKind.EMAIL
        : FieldKind.TEXT,
      maximumLength: maximumLengthIn(name, checks),
      name,
    };
  });
}

export function formValues<T extends FormSchema>(
  form: T,
  textOf: (name: string) => string,
): FormValues<T> {
  const values: Record<string, string> = {};
  for (const field of formFields(form)) {
    values[field.name] = textOf(field.name);
  }
  return values;
}

function checksOf(entry: object): ReadonlyArray<Check> {
  if (!('pipe' in entry) || !Array.isArray(entry.pipe)) {
    return [];
  }
  const pipeEntries: ReadonlyArray<unknown> = entry.pipe;
  const checks: Check[] = [];
  for (const item of pipeEntries) {
    if (typeof item !== 'object' || item == null || !('type' in item)) {
      continue;
    }
    checks.push({
      requirement: 'requirement' in item ? item.requirement : null,
      type: memberNamed(Object.values(CheckType), String(item.type)),
    });
  }
  return checks;
}

function maximumLengthIn(name: string, checks: ReadonlyArray<Check>): number {
  for (const check of checks) {
    if (check.type === CheckType.MAXIMUM_LENGTH && typeof check.requirement === 'number') {
      return check.requirement;
    }
  }
  throw new UnlimitedFieldError(`The form field ${name} has no maximum length.`);
}

type Check = { requirement: unknown; type: CheckType | null };

export type FormField = {
  isRequired: boolean;
  kind: FieldKind;
  maximumLength: number;
  name: string;
};

export type FormSchema = ObjectSchema<ObjectEntries, ErrorMessage<ObjectIssue> | undefined>;

export type FormValues<T extends FormSchema> = InferOutput<T>;
