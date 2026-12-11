import type { JsonWebKeyWithIdentifier, KeyFetcher } from '#source/adapters/access/access-token';
import type { Authenticate } from '#source/adapters/access/authentication';
import type { Dependencies } from '#source/adapters/http/application-handler';
import type { Notifier } from '#source/application/ports';
import type { Environment } from '#source/infrastructure/cloudflare';
import { accessVerifier } from '#source/adapters/access/access-token';
import {
  accessAuthentication,
  developmentAuthentication,
  refuseEveryone,
} from '#source/adapters/access/authentication';
import { caixaListProbe } from '#source/adapters/caixa/caixa-download';
import { caixaPhotoSource } from '#source/adapters/caixa/caixa-photo';
import { databasePorts } from '#source/adapters/database/ports';
import { parseObject } from '#source/adapters/database/rows';
import { emailNotifier, silentNotifier } from '#source/adapters/email/notifier';
import { listingPageSource } from '#source/adapters/listing/listing-page';
import { placeLookup } from '#source/adapters/places/place-lookup';

const DEVELOPMENT_MODE = 'development';

export function dependencies(environment: Environment): Dependencies {
  return {
    authenticate: authentication(environment),
    ports: databasePorts(
      environment.DATABASE,
      () => new Date().toISOString(),
      () => crypto.randomUUID(),
      notifier(environment),
      caixaListProbe(fetch),
      listingPageSource(fetch),
      placeLookup(fetch),
      caixaPhotoSource(fetch),
    ),
  };
}

function notifier(environment: Environment): Notifier {
  const binding = environment.DIGEST_EMAIL;
  const sender = environment.DIGEST_SENDER ?? '';
  if (binding == null || sender.length === 0) {
    return silentNotifier();
  }
  return emailNotifier(binding, {
    applicationUrl: environment.APPLICATION_URL ?? '',
    sender,
  });
}

function authentication(environment: Environment): Authenticate {
  if (
    environment.AUTHENTICATION_MODE === DEVELOPMENT_MODE &&
    environment.DEVELOPMENT_EMAIL != null
  ) {
    return developmentAuthentication(environment.DEVELOPMENT_EMAIL);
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
    const response = await fetcher(url);
    const body = parseObject(await response.text());
    const keys = body['keys'];
    if (!Array.isArray(keys)) {
      return [];
    }
    return keys.filter((key: unknown) => isIdentifiedKey(key));
  };
}

function isIdentifiedKey(key: unknown): key is JsonWebKeyWithIdentifier {
  return typeof key === 'object' && key != null && 'kid' in key && typeof key.kid === 'string';
}
