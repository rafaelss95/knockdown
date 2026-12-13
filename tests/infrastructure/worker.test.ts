import { expect, test } from 'vitest';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { dependencies, keyFetcher } from '#source/infrastructure/composition';
import worker from '#source/infrastructure/worker';
import { sampleGroupName } from '#tests/support/fake';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const LOCAL_URL = 'http://localhost/api/groups';

test('signs the development person in only on localhost', async () => {
  const environment = {
    AUTHENTICATION_MODE: 'development',
    DATABASE: sqliteDatabase(),
    DEVELOPMENT_EMAIL: 'owner@example.test',
  };
  const context = { waitUntil: () => null };
  const local = await worker.fetch(new Request(LOCAL_URL), environment, context);
  const remote = await worker.fetch(
    new Request('https://knockdown.example.test/api/groups'),
    environment,
    context,
  );
  expect({ local: local.status, remote: remote.status }).toEqual({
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
  const fetchKeys = keyFetcher(async () =>
    Response.json({ keys: [{ kid: 'one', kty: 'RSA' }, { kty: 'RSA' }, null] }),
  );
  await expect(
    fetchKeys('https://team.cloudflareaccess.com/cdn-cgi/access/certs'),
  ).resolves.toEqual([{ kid: 'one', kty: 'RSA' }]);
  const empty = keyFetcher(async () => Response.json({ keys: 'none' }));
  await expect(empty('https://team.cloudflareaccess.com/cdn-cgi/access/certs')).resolves.toEqual(
    [],
  );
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
  await expect(Promise.all(waited)).resolves.toEqual([{ failures: [], movedCount: 0 }]);
});

test('e-mails the summary only when the binding and the sender exist', async () => {
  const sent: string[] = [];
  const binding = {
    send: async (message: EmailRecipient): Promise<null> => {
      sent.push(message.to);
      return null;
    },
  };
  const mail = {
    digest: { auctions: [], belowTargetCount: 0, worthwhile: [] },
    groupName: sampleGroupName,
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
  expect(sent).toEqual(['owner@example.test']);
});

type EmailRecipient = { to: string };
