import { expect, test } from "vitest";
import { HttpStatus } from "#source/adapters/http/responses.ts";
import { dependencies, keyFetcher } from "#source/infrastructure/composition.ts";
import worker from "#source/infrastructure/worker.ts";
import { sqliteDatabase } from "#tests/support/sqlite-database.ts";

const LOCAL_URL = "http://localhost/api/groups";

test("signs the development person in only on localhost", async () => {
  const environment = {
    AUTHENTICATION_MODE: "development",
    DATABASE: sqliteDatabase(),
    DEVELOPMENT_EMAIL: "owner@example.test",
  };
  const local = await worker.fetch(new Request(LOCAL_URL), environment);
  const remote = await worker.fetch(
    new Request("https://knockdown.example.test/api/groups"),
    environment,
  );
  expect({ local: local.status, remote: remote.status }).toEqual({
    local: HttpStatus.OK,
    remote: HttpStatus.UNAUTHORIZED,
  });
});

test("refuses everyone when Access is not configured and needs a token when it is", async () => {
  const database = sqliteDatabase();
  const unconfigured = dependencies({ DATABASE: database });
  const configured = dependencies({
    ACCESS_AUDIENCE: "audience",
    ACCESS_TEAM_DOMAIN: "https://team.cloudflareaccess.com",
    DATABASE: database,
  });
  await expect(unconfigured.authenticate(new Request(LOCAL_URL))).resolves.toBeNull();
  await expect(configured.authenticate(new Request(LOCAL_URL))).resolves.toBeNull();
  await expect(
    configured.authenticate(
      new Request(LOCAL_URL, { headers: { "Cf-Access-Jwt-Assertion": "a.b.c" } }),
    ),
  ).resolves.toBeNull();
});

test("reads only identified keys from the team key set", async () => {
  const fetchKeys = keyFetcher(async () =>
    Response.json({ keys: [{ kid: "one", kty: "RSA" }, { kty: "RSA" }, null] }),
  );
  await expect(
    fetchKeys("https://team.cloudflareaccess.com/cdn-cgi/access/certs"),
  ).resolves.toEqual([{ kid: "one", kty: "RSA" }]);
  const empty = keyFetcher(async () => Response.json({ keys: "none" }));
  await expect(empty("https://team.cloudflareaccess.com/cdn-cgi/access/certs")).resolves.toEqual(
    [],
  );
});

test("runs the daily job from the cron trigger", async () => {
  const waited: Promise<unknown>[] = [];
  await worker.scheduled(
    { scheduledTime: 0 },
    { DATABASE: sqliteDatabase() },
    { waitUntil: (promise) => waited.push(promise) },
  );
  await expect(Promise.all(waited)).resolves.toEqual([0]);
});
