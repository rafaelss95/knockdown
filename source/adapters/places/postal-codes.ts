import type { PostalAddress } from '#source/domain/place';

const LOOKUP_TIMEOUT_IN_MILLISECONDS = 4000;
const STATE_CODE_LENGTH = 2;
const viaCepKeys: AddressKeys = {
  city: 'localidade',
  neighborhood: 'bairro',
  state: 'uf',
  street: 'logradouro',
};
const postalCodeProviders: readonly PostalCodeProvider[] = [
  { keys: viaCepKeys, url: (digits) => `https://viacep.com.br/ws/${digits}/json/` },
  {
    keys: { city: 'city', neighborhood: 'neighborhood', state: 'state', street: 'street' },
    url: (digits) => `https://brasilapi.com.br/api/cep/v1/${digits}`,
  },
  { keys: viaCepKeys, url: (digits) => `https://opencep.com/v1/${digits}` },
  {
    keys: { city: 'city', neighborhood: 'district', state: 'state', street: 'address' },
    url: (digits) => `https://cep.awesomeapi.com.br/json/${digits}`,
  },
];

export async function lookUpPostalCode(
  digits: string,
  fetcher: Fetcher = async (url, options) => fetch(url, options),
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
  const address: PostalAddress = {
    city: fieldText(body, keys.city),
    neighborhood: fieldText(body, keys.neighborhood),
    state: fieldText(body, keys.state).toUpperCase(),
    street: fieldText(body, keys.street),
  };
  if (address.city.length === 0 || address.state.length !== STATE_CODE_LENGTH) {
    return null;
  }
  return address;
}

function fieldText(body: unknown, key: string): string {
  if (typeof body !== 'object' || body === null || !(key in body)) {
    return '';
  }
  const value: unknown = Reflect.get(body, key);
  return typeof value === 'string' ? value.trim() : '';
}

type AddressKeys = {
  readonly city: string;
  readonly neighborhood: string;
  readonly state: string;
  readonly street: string;
};

type Fetcher = (url: string, options: RequestInit) => Promise<Response>;

type PostalCodeProvider = { readonly keys: AddressKeys; readonly url: (digits: string) => string };
