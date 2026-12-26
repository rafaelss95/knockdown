import type { InferOutput } from 'valibot';
import { object, string } from 'valibot';

const DIGITS_PATTERN = /^\d+$/u;
export const POSTAL_CODE_LENGTH = 8;
export const stateCodes = [
  'AC',
  'AL',
  'AM',
  'AP',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MG',
  'MS',
  'MT',
  'PA',
  'PB',
  'PE',
  'PI',
  'PR',
  'RJ',
  'RN',
  'RO',
  'RR',
  'RS',
  'SC',
  'SE',
  'SP',
  'TO',
] as const;

export function isStateCode(text: string): boolean {
  return stateCodes.some((code) => code === text);
}

export function isPostalCode(text: string): boolean {
  return text.length === POSTAL_CODE_LENGTH && DIGITS_PATTERN.test(text);
}

export const postalAddressSchema = object({
  city: string(),
  neighborhood: string(),
  state: string(),
  street: string(),
});

export type PostalAddress = InferOutput<typeof postalAddressSchema>;
