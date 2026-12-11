import type { MemberRequest, NewGroupRequest } from '#source/contract/api';
import { GroupSettingsProblem, maximumGroupNameLength } from '#source/domain/group';

const EMAIL_PROBLEM = 'email';

export enum FieldKind {
  EMAIL = 'email',
  TEXT = 'text',
}

export const groupNameForm = {
  name: {
    isRequired: true,
    kind: FieldKind.TEXT,
    maximumLength: maximumGroupNameLength,
    problem: GroupSettingsProblem.NAME,
  },
} as const satisfies FormShape<NewGroupRequest>;

export const memberForm = {
  email: { isRequired: true, kind: FieldKind.EMAIL, problem: EMAIL_PROBLEM },
} as const satisfies FormShape<MemberRequest>;

export function isFieldText(field: FieldShape, text: string): boolean {
  if (field.isRequired && text.length === 0) {
    return false;
  }
  return field.maximumLength == null || text.length <= field.maximumLength;
}

export function formValues<Shape extends FormShape>(
  form: Shape,
  textOf: (name: string, field: FieldShape) => string,
): FormValues<Shape> {
  const values: Record<string, string> = {};
  for (const [name, field] of Object.entries(form)) {
    values[name] = textOf(name, field);
  }
  return values as FormValues<Shape>;
}

export type FieldName<Shape> = Extract<keyof Shape, string>;

export type FieldShape = {
  isRequired: boolean;
  kind: FieldKind;
  maximumLength?: number | undefined;
  problem: string;
};

export type FormShape<Request = Record<string, string>> = {
  readonly [Name in keyof Request]: FieldShape;
};

export type FormValues<Shape> = Record<FieldName<Shape>, string>;
