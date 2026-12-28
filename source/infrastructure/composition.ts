import type { JsonWebKeyWithIdentifier, KeyFetcher } from '#source/adapters/access/access-token';
import type { Authenticate } from '#source/adapters/access/authentication';
import type { Dependencies } from '#source/adapters/http/application-handler';
import type { Notifier } from '#source/application/ports';
import type { Environment } from '#source/infrastructure/cloudflare';
import { AccessKeysFetchError } from '#source/adapters/access/access-keys-fetch-error';
import { accessVerifier } from '#source/adapters/access/access-token';
import {
  accessAuthentication,
  developmentAuthentication,
  refuseEveryone,
} from '#source/adapters/access/authentication';
import { caixaListProbe } from '#source/adapters/caixa/caixa-download';
import { databasePorts } from '#source/adapters/database/ports';
import { parseObject } from '#source/adapters/database/rows';
import { emailNotifier, silentNotifier } from '#source/adapters/email/notifier';
import { listingPageSource } from '#source/adapters/listing/listing-page';
import { placeLookup } from '#source/adapters/places/place-lookup';

const ADMINISTRATOR_SEPARATOR = ',';
const DEVELOPMENT_MODE = 'development';
const KEY_FETCH_TIMEOUT_IN_MILLISECONDS = 5000;
const authentications = new Map<string, Authenticate>();

export function dependencies(environment: Environment): Dependencies {
  return {
    authenticate: authentication(environment),
    ports: databasePorts(environment.DATABASE, {
      accessAdministrators: accessAdministrators(environment),
      clock: () => new Date().toISOString(),
      identifiers: () => crypto.randomUUID(),
      listProbe: caixaListProbe(fetch),
      listingPages: listingPageSource(fetch),
      notifier: notifier(environment),
      places: placeLookup(fetch),
    }),
  };
}

function accessAdministrators(environment: Environment): ReadonlyArray<string> {
  const configured = (environment.ACCESS_ADMINISTRATORS ?? '')
    .split(ADMINISTRATOR_SEPARATOR)
    .flatMap((entry) => {
      const email = entry.trim().toLowerCase();
      return email.length === 0 ? [] : [email];
    });
  const developmentEmail = developmentEmailOf(environment);
  return [
    ...new Set(
      developmentEmail == null ? configured : [...configured, developmentEmail.toLowerCase()],
    ),
  ];
}

function developmentEmailOf(environment: Environment): string | null {
  return environment.AUTHENTICATION_MODE === DEVELOPMENT_MODE
    ? (environment.DEVELOPMENT_EMAIL ?? null)
    : null;
}

function notifier(environment: Environment): Notifier {
  const binding = environment.DIGEST_EMAIL;
  const sender = environment.DIGEST_SENDER ?? '';
  if (binding == null || sender.length === 0) {
    return silentNotifier();
  }
  return emailNotifier(binding, { applicationUrl: environment.APPLICATION_URL ?? '', sender });
}

function authentication(environment: Environment): Authenticate {
  const key = [
    environment.AUTHENTICATION_MODE,
    environment.DEVELOPMENT_EMAIL,
    environment.ACCESS_AUDIENCE,
    environment.ACCESS_TEAM_DOMAIN,
  ].join(' ');
  const known = authentications.get(key);
  if (known != null) {
    return known;
  }
  const built = builtAuthentication(environment);
  authentications.set(key, built);
  return built;
}

function builtAuthentication(environment: Environment): Authenticate {
  const developmentEmail = developmentEmailOf(environment);
  if (developmentEmail != null) {
    return developmentAuthentication(developmentEmail);
  }
  const audience = environment.ACCESS_AUDIENCE ?? '';
  const teamDomain = environment.ACCESS_TEAM_DOMAIN ?? '';
  if (audience.length === 0 || teamDomain.length === 0) {
    return refuseEveryone();
  }
  const verify = accessVerifier({ audience, teamDomain }, keyFetcher(fetch), () => Date.now());
  return accessAuthentication(verify);
}

export function keyFetcher(fetcher: typeof fetch): KeyFetcher {
  return async (url) => {
    try {
      const response = await fetcher(url, {
        signal: AbortSignal.timeout(KEY_FETCH_TIMEOUT_IN_MILLISECONDS),
      });
      if (!response.ok) {
        throw new AccessKeysFetchError(`The Access keys answered ${String(response.status)}`);
      }
      const { keys } = parseObject(await response.text());
      if (!Array.isArray(keys)) {
        throw new AccessKeysFetchError('The Access keys came without a key list');
      }
      return keys.filter((key: unknown) => isIdentifiedKey(key));
    } catch (error) {
      if (error instanceof AccessKeysFetchError) {
        throw error;
      }
      throw new AccessKeysFetchError(error instanceof Error ? error.message : String(error));
    }
  };
}

function isIdentifiedKey(key: unknown): key is JsonWebKeyWithIdentifier {
  return typeof key === 'object' && key != null && 'kid' in key && typeof key.kid === 'string';
}
