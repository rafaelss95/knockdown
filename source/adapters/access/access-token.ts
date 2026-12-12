const KEY_CACHE_DURATION_IN_MILLISECONDS = 3_600_000;
const SECOND_IN_MILLISECONDS = 1000;
const TOKEN_PART_COUNT = 3;
const SIGNATURE_ALGORITHM = 'RS256';
const CHARACTERS_PER_ENCODED_BLOCK = 4;
const encoder = new TextEncoder();

export function accessVerifier(
  settings: AccessSettings,
  fetchKeys: KeyFetcher,
  now: () => number,
): AccessVerifier {
  let cachedKeys: readonly JsonWebKeyWithIdentifier[] = [];
  let cachedAt = Number.NEGATIVE_INFINITY;
  const keys = async (): Promise<readonly JsonWebKeyWithIdentifier[]> => {
    if (now() - cachedAt > KEY_CACHE_DURATION_IN_MILLISECONDS || cachedKeys.length === 0) {
      cachedKeys = await fetchKeys(`${settings.teamDomain}/cdn-cgi/access/certs`);
      cachedAt = now();
    }
    return cachedKeys;
  };
  return async (token) => {
    const parts = token.split('.');
    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    if (
      parts.length !== TOKEN_PART_COUNT ||
      encodedHeader == null ||
      encodedPayload == null ||
      encodedSignature == null
    ) {
      return null;
    }
    const header = decodeJson(encodedHeader);
    const payload = decodeJson(encodedPayload);
    if (header == null || payload == null || header.alg !== SIGNATURE_ALGORITHM) {
      return null;
    }
    const knownKeys = await keys();
    const jwk = knownKeys.find((key) => key.kid === header.kid) ?? null;
    if (jwk == null) {
      return null;
    }
    const isSigned = await verifySignature(
      jwk,
      `${encodedHeader}.${encodedPayload}`,
      encodedSignature,
    );
    return isSigned ? emailFrom(payload, settings, now()) : null;
  };
}

function emailFrom(
  payload: Claims,
  settings: AccessSettings,
  nowInMilliseconds: number,
): string | null {
  const audience = payload.aud;
  const audiences = Array.isArray(audience) ? audience : [audience];
  const expiry = payload.exp;
  const email = payload.email;
  const isValid =
    audiences.includes(settings.audience) &&
    payload.iss === settings.teamDomain &&
    typeof expiry === 'number' &&
    expiry * SECOND_IN_MILLISECONDS > nowInMilliseconds &&
    typeof email === 'string';
  return isValid ? email : null;
}

async function verifySignature(
  jwk: JsonWebKey,
  signedText: string,
  encodedSignature: string,
): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { hash: 'SHA-256', name: 'RSASSA-PKCS1-v1_5' },
      false,
      ['verify'],
    );
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      decodeBase64Url(encodedSignature),
      encoder.encode(signedText),
    );
  } catch {
    return false;
  }
}

function decodeJson(encoded: string): Claims | null {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(decodeBase64Url(encoded)));
    if (typeof parsed !== 'object' || parsed == null || Array.isArray(parsed)) {
      return null;
    }
    return Object.fromEntries(Object.entries(parsed));
  } catch {
    return null;
  }
}

export function decodeBase64Url(encoded: string): Uint8Array<ArrayBuffer> {
  const base64 = encoded.replaceAll('-', '+').replaceAll('_', '/');
  const paddedLength =
    Math.ceil(base64.length / CHARACTERS_PER_ENCODED_BLOCK) * CHARACTERS_PER_ENCODED_BLOCK;
  const binary = atob(base64.padEnd(paddedLength, '='));
  return Uint8Array.from(binary, (character) => character.codePointAt(0) ?? 0);
}

export type AccessSettings = { readonly audience: string; readonly teamDomain: string };

export type AccessVerifier = (token: string) => Promise<string | null>;

type Claims = Readonly<Record<string, unknown>>;

export type JsonWebKeyWithIdentifier = JsonWebKey & KeyIdentity;

type KeyIdentity = { readonly kid: string };

export type KeyFetcher = (url: string) => Promise<readonly JsonWebKeyWithIdentifier[]>;
