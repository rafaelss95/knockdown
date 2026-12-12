import type { JsonWebKeyWithIdentifier } from '#source/adapters/access/access-token';

const MODULUS_LENGTH_IN_BITS = 2048;
const PUBLIC_EXPONENT = new Uint8Array([1, 0, 1]);
const encoder = new TextEncoder();

export async function signingKeys(): Promise<SigningKeys> {
  const pair = await crypto.subtle.generateKey(
    {
      hash: 'SHA-256',
      modulusLength: MODULUS_LENGTH_IN_BITS,
      name: 'RSASSA-PKCS1-v1_5',
      publicExponent: PUBLIC_EXPONENT,
    },
    true,
    ['sign', 'verify'],
  );
  const publicKey = await crypto.subtle.exportKey('jwk', pair.publicKey);
  return { privateKey: pair.privateKey, publicKey: { ...publicKey, kid: 'test-key' } };
}

export async function signToken(
  keys: SigningKeys,
  header: Readonly<Record<string, unknown>>,
  claims: Readonly<Record<string, unknown>>,
): Promise<string> {
  const encodedHeader = encodeBase64Url(encoder.encode(JSON.stringify(header)));
  const encodedPayload = encodeBase64Url(encoder.encode(JSON.stringify(claims)));
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    keys.privateKey,
    encoder.encode(`${encodedHeader}.${encodedPayload}`),
  );
  return `${encodedHeader}.${encodedPayload}.${encodeBase64Url(new Uint8Array(signature))}`;
}

function encodeBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCodePoint(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/u, '');
}

export type SigningKeys = {
  readonly privateKey: CryptoKey;
  readonly publicKey: JsonWebKeyWithIdentifier;
};
