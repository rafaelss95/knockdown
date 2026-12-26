import type { PostalAddress } from '#source/domain/place';

const LOOKUP_TIMEOUT_IN_MILLISECONDS = 4000;
const STATE_CODE_LENGTH = 2;
const viaCepKeys: AddressKeys = {
  city: 'localidade',
  neighborhood: 'bairro',
  state: 'uf',
  street: 'logradouro',
};
const postalCodeProviders = [
  { keys: viaCepKeys, url: (digits): string => `https://viacep.com.br/ws/${digits}/json/` },
  {
    keys: { city: 'city', neighborhood: 'neighborhood', state: 'state', street: 'street' },
    url: (digits): string => `https://brasilapi.com.br/api/cep/v1/${digits}`,
  },
  { keys: viaCepKeys, url: (digits): string => `https://opencep.com/v1/${digits}` },
  {
    keys: { city: 'city', neighborhood: 'district', state: 'state', street: 'address' },
    url: (digits): string => `https://cep.awesomeapi.com.br/json/${digits}`,
  },
] as const satisfies ReadonlyArray<PostalCodeProvider>;

export async function lookUpPostalCode(
  digits: string,
  fetcher: Fetcher,
): Promise<PostalAddress | null> {
  for (const provider of postalCodeProviders) {
    const address = await askProvider(provider, digits, fetcher);
    if (address != null) {
      return address;
    }
  }
  return null;
}

async function askProvider(
  provider: PostalCodeProvider,
  digits: string,
  fetcher: Fetcher,
): Promise<PostalAddress | null> {
  try {
    const response = await fetcher(provider.url(digits), {
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_IN_MILLISECONDS),
    });
    if (!response.ok) {
      return null;
    }
    const body: unknown = await response.json();
    return addressFrom(body, provider.keys);
  } catch {
    return null;
  }
}

function addressFrom(body: unknown, keys: AddressKeys): PostalAddress | null {
  const city = fieldText(body, keys.city);
  const state = fieldText(body, keys.state);
  if (city == null || state?.length !== STATE_CODE_LENGTH) {
    return null;
  }
  return {
    city,
    neighborhood: fieldText(body, keys.neighborhood) ?? '',
    state: state.toUpperCase(),
    street: fieldText(body, keys.street) ?? '',
  };
}

function fieldText(body: unknown, key: string): string | null {
  if (typeof body !== 'object' || body == null || !(key in body)) {
    return null;
  }
  const value: unknown = Reflect.get(body, key);
  const text = typeof value === 'string' ? value.trim() : '';
  return text.length > 0 ? text : null;
}

type AddressKeys = { city: string; neighborhood: string; state: string; street: string };

type Fetcher = (url: string, options: RequestInit) => Promise<Response>;

type PostalCodeProvider = { keys: AddressKeys; url: (digits: string) => string };
