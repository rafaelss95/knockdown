import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import {
  databaseIdFrom,
  databaseName,
  deployConfiguration,
  deploySettings,
} from "#source/checks/deployment.ts";

const deployConfigurationFile = "wrangler.deploy.json";
const databaseLocation = "enam";

function wrangler(commandArguments: readonly string[]): string {
  return execFileSync("npx", ["wrangler", ...commandArguments], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

const settings = deploySettings(process.env);
if (settings == null) {
  process.stdout.write(
    "Skipping the deploy: CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is not set.\n",
  );
} else {
  let databaseId = databaseIdFrom(wrangler(["d1", "list", "--json"]));
  if (databaseId == null) {
    wrangler(["d1", "create", databaseName(), "--location", databaseLocation]);
    databaseId = databaseIdFrom(wrangler(["d1", "list", "--json"]));
  }
  if (databaseId == null) {
    throw new Error("The D1 database could not be found or created.");
  }
  writeFileSync(
    deployConfigurationFile,
    deployConfiguration(readFileSync("wrangler.json", "utf8"), databaseId, settings),
  );
  wrangler([
    "d1",
    "migrations",
    "apply",
    databaseName(),
    "--remote",
    "--config",
    deployConfigurationFile,
  ]);
  process.stdout.write(wrangler(["deploy", "--config", deployConfigurationFile]));
}
