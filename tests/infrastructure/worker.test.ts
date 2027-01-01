import { expect, test } from 'vitest';
import { AccessKeysFetchError } from '#source/adapters/access/access-keys-fetch-error';
import { handleRequest } from '#source/adapters/http/application-handler';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { ApiProblem } from '#source/contract/api-problem';
import { dependencies, keyFetcher } from '#source/infrastructure/composition';
import worker from '#source/infrastructure/worker';
import { SAMPLE_GROUP_NAME } from '#tests/support/fake';
import { testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const KEYS_URL = 'https://team.cloudflareaccess.com/cdn-cgi/access/certs';
const LOCAL_URL = 'http://localhost/api/groups';

test('signs the development person in only on localhost', async () => {
  const environment = {
    AUTHENTICATION_MODE: 'development',
    DATABASE: sqliteDatabase(),
    DEVELOPMENT_EMAIL: 'owner@example.test',
  };
  const context = { waitUntil: (): null => null };
  const local = await worker.fetch(new Request(LOCAL_URL), environment, context);
  const remote = await worker.fetch(
    new Request('https://knockdown.example.test/api/groups'),
    environment,
    context,
  );
  expect({ local: local.status, remote: remote.status }).toStrictEqual({
    local: HttpResponseStatus.OK,
    remote: HttpResponseStatus.UNAUTHORIZED,
  });
});

test('refuses everyone when Access is not configured and needs a token when it is', async () => {
  const database = sqliteDatabase();
  const unconfigured = dependencies({ DATABASE: database });
  const configured = dependencies({
    ACCESS_AUDIENCE: 'audience',
    ACCESS_TEAM_DOMAIN: 'https://team.cloudflareaccess.com',
    DATABASE: database,
  });
  await expect(unconfigured.authenticate(new Request(LOCAL_URL))).resolves.toBeNull();
  await expect(configured.authenticate(new Request(LOCAL_URL))).resolves.toBeNull();
  await expect(
    configured.authenticate(
      new Request(LOCAL_URL, { headers: { 'Cf-Access-Jwt-Assertion': 'a.b.c' } }),
    ),
  ).resolves.toBeNull();
});

test('reads only identified keys from the team key set', async () => {
  const fetchKeys = keyFetcher(() =>
    Promise.resolve(Response.json({ keys: [{ kid: 'one', kty: 'RSA' }, { kty: 'RSA' }, null] })),
  );
  await expect(fetchKeys(KEYS_URL)).resolves.toStrictEqual([{ kid: 'one', kty: 'RSA' }]);
});

test('reports the Access keys as unavailable when they cannot be read', async () => {
  const failures = [
    keyFetcher(() => Promise.resolve(Response.json({ keys: 'none' }))),
    keyFetcher(() =>
      Promise.resolve(new Response('busy', { status: HttpResponseStatus.OUT_OF_SERVICE })),
    ),
    keyFetcher(() => Promise.reject(new TypeError('Network down.'))),
  ];
  for (const fetchKeys of failures) {
    await expect(fetchKeys(KEYS_URL)).rejects.toThrow(AccessKeysFetchError);
  }
});

test('builds the Access check once for every request of a Worker', () => {
  const environment = {
    ACCESS_AUDIENCE: 'audience',
    ACCESS_TEAM_DOMAIN: 'https://team.cloudflareaccess.com',
    DATABASE: sqliteDatabase(),
  };
  expect(dependencies(environment).authenticate).toBe(dependencies(environment).authenticate);
});

test('answers in JSON when the Access keys cannot be read', async () => {
  const response = await handleRequest(new Request(LOCAL_URL), {
    authenticate: () => Promise.reject(new AccessKeysFetchError('busy')),
    ports: testPorts(),
  });
  expect(response.status).toBe(HttpResponseStatus.OUT_OF_SERVICE);
  await expect(response.json()).resolves.toStrictEqual({ problems: [ApiProblem.FAILED] });
});

test('runs the daily job from the cron trigger', async () => {
  const waited: Promise<unknown>[] = [];
  await worker.scheduled(
    { scheduledTime: 0 },
    { DATABASE: sqliteDatabase() },
    {
      waitUntil: (promise) => {
        waited.push(promise);
      },
    },
  );
  await expect(Promise.all(waited)).resolves.toStrictEqual([{ failures: [] }]);
});

test('e-mails the summary only when the binding and the sender exist', async () => {
  const sent: string[] = [];
  const binding = {
    send: (message: EmailRecipient): Promise<null> => {
      sent.push(message.to);
      return Promise.resolve(null);
    },
  };
  const mail = {
    digest: { auctions: [], belowTargetCount: 0, worthwhileLots: [] },
    groupName: SAMPLE_GROUP_NAME,
    recipients: ['owner@example.test'],
  };
  const unsigned = dependencies({ DATABASE: sqliteDatabase(), DIGEST_EMAIL: binding });
  await expect(unsigned.ports.notifier.sendDigest(mail)).resolves.toBe(0);
  const configured = dependencies({
    APPLICATION_URL: 'https://knockdown.example.test',
    DATABASE: sqliteDatabase(),
    DIGEST_EMAIL: binding,
    DIGEST_SENDER: 'knockdown@example.test',
  });
  await expect(configured.ports.notifier.sendDigest(mail)).resolves.toBe(1);
  expect(sent).toStrictEqual(['owner@example.test']);
});

test('takes the administrators of the access from the deploy and adds the development person only in development', () => {
  const database = sqliteDatabase();
  const base = { DATABASE: database, DEVELOPMENT_EMAIL: 'Developer@example.test' };
  const configured = {
    ...base,
    ACCESS_ADMINISTRATORS: ' Owner@Example.test, partner@example.test,',
  };
  expect(
    dependencies({ ...configured, AUTHENTICATION_MODE: 'access' }).ports.accessAdministrators,
  ).toStrictEqual(['owner@example.test', 'partner@example.test']);
  expect(
    dependencies({ ...base, AUTHENTICATION_MODE: 'development' }).ports.accessAdministrators,
  ).toStrictEqual(['developer@example.test']);
  expect(
    dependencies({ ...base, AUTHENTICATION_MODE: 'access' }).ports.accessAdministrators,
  ).toStrictEqual([]);
});

type EmailRecipient = { to: string };
