const stateCodeList = [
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

export function stateCodes(): readonly string[] {
  return stateCodeList;
}

export function isStateCode(text: string): boolean {
  return stateCodeList.some((code) => code === text);
}

export function isPostalCode(text: string): boolean {
  return /^\d{8}$/u.test(text);
}

export type PostalAddress = {
  city: string;
  neighborhood: string;
  state: string;
  street: string;
};
