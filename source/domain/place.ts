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
  return /^\d{8}$/u.test(text);
}

export type PostalAddress = {
  readonly city: string;
  readonly neighborhood: string;
  readonly state: string;
  readonly street: string;
};
