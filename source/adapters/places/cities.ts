const LOOKUP_TIMEOUT_IN_MILLISECONDS = 6000;
const lowerWords = new Set(['d', 'da', 'das', 'de', 'do', 'dos', 'e']);
const cityProviders = [
  (stateCode): string =>
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${stateCode}/municipios?orderBy=nome`,
  (stateCode): string => `https://brasilapi.com.br/api/ibge/municipios/v1/${stateCode}`,
] as const satisfies ReadonlyArray<(stateCode: string) => string>;

export async function loadCities(
  stateCode: string,
  fetcher: Fetcher,
): Promise<ReadonlyArray<string>> {
  for (const provider of cityProviders) {
    const cities = await askProvider(provider(stateCode), fetcher);
    if (cities.length > 0) {
      return cities;
    }
  }
  return [];
}

async function askProvider(url: string, fetcher: Fetcher): Promise<ReadonlyArray<string>> {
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
      if (name != null) {
        names.push(name);
      }
    }
    return names.toSorted((one, other) => one.localeCompare(other, 'pt-BR'));
  } catch {
    return [];
  }
}

function nameOf(item: unknown): string | null {
  if (typeof item !== 'object' || item == null || !('nome' in item)) {
    return null;
  }
  const value: unknown = Reflect.get(item, 'nome');
  const name = typeof value === 'string' ? value.trim() : '';
  if (name.length === 0) {
    return null;
  }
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
