import type { JsonWebKeyWithIdentifier, KeyFetcher } from "#source/adapters/access/access-token.ts";
import type { Authenticate } from "#source/adapters/access/authentication.ts";
import type { Dependencies } from "#source/adapters/http/application-handler.ts";
import type { Environment } from "#source/infrastructure/cloudflare.ts";
import { accessVerifier } from "#source/adapters/access/access-token.ts";
import {
  accessAuthentication,
  developmentAuthentication,
  refuseEveryone,
} from "#source/adapters/access/authentication.ts";
import { databasePorts } from "#source/adapters/database/ports.ts";
import { parseObject } from "#source/adapters/database/rows.ts";

const DEVELOPMENT_MODE = "development";

export function dependencies(environment: Environment): Dependencies {
  return {
    authenticate: authentication(environment),
    ports: databasePorts(
      environment.DATABASE,
      () => new Date().toISOString(),
      () => crypto.randomUUID(),
    ),
  };
}

function authentication(environment: Environment): Authenticate {
  if (
    environment.AUTHENTICATION_MODE === DEVELOPMENT_MODE &&
    environment.DEVELOPMENT_EMAIL != null
  ) {
    return developmentAuthentication(environment.DEVELOPMENT_EMAIL);
  }
  const audience = environment.ACCESS_AUDIENCE ?? "";
  const teamDomain = environment.ACCESS_TEAM_DOMAIN ?? "";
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
    const keys = body["keys"];
    if (!Array.isArray(keys)) {
      return [];
    }
    return keys.filter((key: unknown) => isIdentifiedKey(key));
  };
}

function isIdentifiedKey(key: unknown): key is JsonWebKeyWithIdentifier {
  return typeof key === "object" && key != null && "kid" in key && typeof key.kid === "string";
}
