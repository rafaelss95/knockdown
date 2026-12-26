const KEY_CACHE_DURATION_IN_MILLISECONDS = 3_600_000;
const KEY_REFRESH_INTERVAL_IN_MILLISECONDS = 60_000;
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
  const keyNamed = keyRing(settings, fetchKeys, now);
  return async (token) => {
    const parts = readToken(token);
    if (parts == null) {
      return null;
    }
    const jwk = await keyNamed(parts.keyIdentifier);
    if (jwk == null) {
      return null;
    }
    const isSigned = await verifySignature(jwk, parts.signedText, parts.signature);
    return isSigned ? emailFrom(parts.payload, settings, now()) : null;
  };
}

function keyRing(settings: AccessSettings, fetchKeys: KeyFetcher, now: () => number): KeyFinder {
  let cachedKeys: ReadonlyArray<JsonWebKeyWithIdentifier> = [];
  let cachedAt = Number.NEGATIVE_INFINITY;
  const refreshed = async (): Promise<ReadonlyArray<JsonWebKeyWithIdentifier>> => {
    cachedKeys = await fetchKeys(`${settings.teamDomain}/cdn-cgi/access/certs`);
    cachedAt = now();
    return cachedKeys;
  };
  return async (keyIdentifier) => {
    const isStale =
      now() - cachedAt > KEY_CACHE_DURATION_IN_MILLISECONDS || cachedKeys.length === 0;
    const known = (isStale ? await refreshed() : cachedKeys).find(
      (key) => key.kid === keyIdentifier,
    );
    if (known != null || now() - cachedAt <= KEY_REFRESH_INTERVAL_IN_MILLISECONDS) {
      return known ?? null;
    }
    const fresh = await refreshed();
    return fresh.find((key) => key.kid === keyIdentifier) ?? null;
  };
}

function readToken(token: string): TokenParts | null {
  const parts = token.split('.');
  const [encodedHeader = '', encodedPayload = '', signature = ''] = parts;
  const header = decodeJson(encodedHeader);
  const payload = decodeJson(encodedPayload);
  if (parts.length !== TOKEN_PART_COUNT || header?.alg !== SIGNATURE_ALGORITHM || payload == null) {
    return null;
  }
  return {
    keyIdentifier: header.kid,
    payload,
    signature,
    signedText: `${encodedHeader}.${encodedPayload}`,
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
  const { email } = payload;
  const isCurrent =
    typeof expiry === 'number' && expiry * SECOND_IN_MILLISECONDS > nowInMilliseconds;
  const isForThisApp = audiences.includes(settings.audience) && payload.iss === settings.teamDomain;
  return isCurrent && isForThisApp && typeof email === 'string' ? email : null;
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

function decodeBase64Url(encoded: string): Uint8Array<ArrayBuffer> {
  const base64 = encoded.replaceAll('-', '+').replaceAll('_', '/');
  const paddedLength =
    Math.ceil(base64.length / CHARACTERS_PER_ENCODED_BLOCK) * CHARACTERS_PER_ENCODED_BLOCK;
  const binary = atob(base64.padEnd(paddedLength, '='));
  return Uint8Array.from(binary, (character) => character.codePointAt(0) ?? 0);
}

export type AccessSettings = { audience: string; teamDomain: string };

export type AccessVerifier = (token: string) => Promise<string | null>;

type Claims = Readonly<Record<string, unknown>>;

export type JsonWebKeyWithIdentifier = JsonWebKey & KeyIdentity;

export type KeyFetcher = (url: string) => Promise<ReadonlyArray<JsonWebKeyWithIdentifier>>;

type KeyFinder = (keyIdentifier: unknown) => Promise<JsonWebKeyWithIdentifier | null>;

type KeyIdentity = { kid: string };

type TokenParts = {
  keyIdentifier: unknown;
  payload: Claims;
  signature: string;
  signedText: string;
};
