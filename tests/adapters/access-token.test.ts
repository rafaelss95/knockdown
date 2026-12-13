import { expect, test } from 'vitest';
import type { JsonWebKeyWithIdentifier } from '#source/adapters/access/access-token';
import { accessVerifier, decodeBase64Url } from '#source/adapters/access/access-token';
import { signingKeys, signToken } from '#tests/support/access-tokens';

const NOW_IN_MILLISECONDS = Date.parse('2026-12-09T09:00:00.000Z');
const SECOND_IN_MILLISECONDS = 1000;
const FETCH_COUNT_AFTER_ROTATION = 2;
const REFRESH_WAIT_IN_MILLISECONDS = 61_000;
const ROTATED_KEY = 'rotated-key';
const HOUR_IN_SECONDS = 3600;
const CACHE_EXPIRY_IN_HOURS = 2;
const LATER_IN_MILLISECONDS =
  NOW_IN_MILLISECONDS + CACHE_EXPIRY_IN_HOURS * HOUR_IN_SECONDS * SECOND_IN_MILLISECONDS;
const settings = {
  audience: 'knockdown-audience',
  teamDomain: 'https://partners.cloudflareaccess.com',
};
const header = { alg: 'RS256', kid: 'test-key' };
const claims = {
  aud: [settings.audience],
  email: 'owner@example.test',
  exp: NOW_IN_MILLISECONDS / SECOND_IN_MILLISECONDS + HOUR_IN_SECONDS,
  iss: settings.teamDomain,
};

test('accepts a token signed by the team key for the application audience', async () => {
  const keys = await signingKeys();
  const fetched: string[] = [];
  let now = NOW_IN_MILLISECONDS;
  const verify = accessVerifier(
    settings,
    async (url) => {
      fetched.push(url);
      return [keys.publicKey];
    },
    () => now,
  );
  const listed = await signToken(keys, header, claims);
  const single = await signToken(keys, header, { ...claims, aud: settings.audience });
  const later = await signToken(keys, header, { ...claims, exp: LATER_IN_MILLISECONDS });
  await expect(verify(listed)).resolves.toBe('owner@example.test');
  await expect(verify(single)).resolves.toBe('owner@example.test');
  now = LATER_IN_MILLISECONDS;
  await expect(verify(later)).resolves.toBe('owner@example.test');
  expect(fetched).toEqual([
    'https://partners.cloudflareaccess.com/cdn-cgi/access/certs',
    'https://partners.cloudflareaccess.com/cdn-cgi/access/certs',
  ]);
});

test('reads the keys again once when a token names a key it does not know yet', async () => {
  const keys = await signingKeys();
  const rotated = { ...keys.publicKey, kid: ROTATED_KEY };
  let served: JsonWebKeyWithIdentifier[] = [keys.publicKey];
  let fetchCount = 0;
  let now = NOW_IN_MILLISECONDS;
  const verify = accessVerifier(
    settings,
    async () => {
      fetchCount += 1;
      return served;
    },
    () => now,
  );
  await expect(verify(await signToken(keys, header, claims))).resolves.toBe('owner@example.test');
  served = [rotated];
  const renamed = await signToken(keys, { ...header, kid: ROTATED_KEY }, claims);
  await expect(verify(renamed)).resolves.toBeNull();
  expect(fetchCount).toBe(1);
  now += REFRESH_WAIT_IN_MILLISECONDS;
  await expect(verify(renamed)).resolves.toBe('owner@example.test');
  expect(fetchCount).toBe(FETCH_COUNT_AFTER_ROTATION);
});

test('refuses tokens that are expired, foreign, unsigned, or malformed', async () => {
  const keys = await signingKeys();
  const other = await signingKeys();
  const verify = accessVerifier(
    settings,
    async () => [keys.publicKey],
    () => NOW_IN_MILLISECONDS,
  );
  const tokens = [
    await signToken(keys, header, {
      ...claims,
      exp: NOW_IN_MILLISECONDS / SECOND_IN_MILLISECONDS - 1,
    }),
    await signToken(keys, header, { ...claims, aud: ['another-application'] }),
    await signToken(keys, header, { ...claims, iss: 'https://elsewhere.example.test' }),
    await signToken(keys, header, { ...claims, email: null }),
    await signToken(keys, { ...header, alg: 'none' }, claims),
    await signToken(keys, { ...header, kid: 'unknown' }, claims),
    await signToken(other, header, claims),
    'only.two',
    'not-base64.%%%.signature',
    `${btoa('[]')}.${btoa('{}')}.signature`,
  ];
  const results = await Promise.all(tokens.map((token) => verify(token)));
  expect(results.every((result) => result == null)).toBe(true);
});

test('decodes base64url without padding', () => {
  expect(new TextDecoder().decode(decodeBase64Url('a25vY2tkb3du'))).toBe('knockdown');
});
