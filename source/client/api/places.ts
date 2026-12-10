const LOOKUP_TIMEOUT_IN_MILLISECONDS = 6000;
const lowerWords = new Set(['d', 'da', 'das', 'de', 'do', 'dos', 'e']);
const cityProviders: readonly ((stateCode: string) => string)[] = [
  (stateCode) =>
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${stateCode}/municipios?orderBy=nome`,
  (stateCode) => `https://brasilapi.com.br/api/ibge/municipios/v1/${stateCode}`,
];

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

export async function loadCities(
  stateCode: string,
  fetcher: Fetcher = async (url, options) => fetch(url, options),
): Promise<readonly string[]> {
  for (const provider of cityProviders) {
    const cities = await askProvider(provider(stateCode), fetcher);
    if (cities.length > 0) {
      return cities;
    }
  }
  return [];
}

async function askProvider(url: string, fetcher: Fetcher): Promise<readonly string[]> {
  try {
    const response = await fetcher(url, {
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_IN_MILLISECONDS),
    });
    if (!response.ok) {
      return [];
    }
    const body: unknown = await response.json();
    if (!Array.isArray(body)) {
      return [];
    }
    const names: string[] = [];
    for (const item of body) {
      const name = nameOf(item);
      if (name.length > 0) {
        names.push(name);
      }
    }
    return names.toSorted((one, other) => one.localeCompare(other, 'pt-BR'));
  } catch {
    return [];
  }
}

function nameOf(item: unknown): string {
  if (typeof item !== 'object' || item === null || !('nome' in item)) {
    return '';
  }
  const value: unknown = Reflect.get(item, 'nome');
  if (typeof value !== 'string') {
    return '';
  }
  const name = value.trim();
  return name === name.toUpperCase() ? titleCase(name) : name;
}

function titleCase(name: string): string {
  return name
    .toLowerCase()
    .split(' ')
    .map((word, index) =>
      index > 0 && lowerWords.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');
}

type Fetcher = (url: string, options: RequestInit) => Promise<Response>;
