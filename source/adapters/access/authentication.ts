import type { AccessVerifier } from '#source/adapters/access/access-token.ts';

const ACCESS_HEADER = 'Cf-Access-Jwt-Assertion';
const localHosts = new Set(['127.0.0.1', 'localhost']);

export function accessAuthentication(verify: AccessVerifier): Authenticate {
  return async (request) => {
    const token = request.headers.get(ACCESS_HEADER);
    return token == null ? null : verify(token);
  };
}

export function developmentAuthentication(email: string): Authenticate {
  return async (request) => (localHosts.has(new URL(request.url).hostname) ? email : null);
}

export function refuseEveryone(): Authenticate {
  return async () => null;
}

export type Authenticate = (request: Request) => Promise<string | null>;
