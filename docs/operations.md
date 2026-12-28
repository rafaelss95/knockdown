# Operations

This guide covers local development, the one-time Cloudflare setup, deployment, and day-to-day care. The reasons behind each choice are in [decisions.md](decisions.md).

## Local development

1. Install Node 22.23.5, the version in `.node-version`, and pnpm 10.28.0, the version in `package.json`.
2. Run `pnpm install --frozen-lockfile`.
3. Copy `.dev.vars.example` to `.dev.vars`. It turns on the development sign-in for `localhost` with the e-mail it names.
4. Run `pnpm run database:migrate` to create the local D1 database.
5. Run `pnpm run dev` and open `http://localhost:8787`.

`pnpm run dev` builds the React app into `dist` with Vite before Wrangler starts. Wrangler serves the app at `/` and runs the Worker for `/api`. The development sign-in only works on `localhost`, and the deployed Worker always uses Cloudflare Access.

To see a change of the interface at once, keep `pnpm run dev` running, run `pnpm exec vite` in another terminal, and open the address it prints. Vite updates the open page on each save and sends the API calls to Wrangler. It does not send the headers of `source/client/public/_headers`, so check a change to the Content Security Policy on `http://localhost:8787`.

## One-time Cloudflare setup

### 1. Start on the Workers Free plan

There is nothing to turn on. Knockdown starts on the Free plan, and the import sends a state list in parts to stay inside its CPU limit (D-49). [Plan limits](#plan-limits) says when to move to Workers Paid.

### 2. Create the API token

1. Open the Cloudflare dashboard, then My Profile, then API Tokens, then Create Token.
2. Start from the "Edit Cloudflare Workers" template.
3. Add the permissions Account, D1, Edit and Account, Workers R2 Storage, Edit. The second one lets the weekly backup write to R2.
4. Limit the token to your account and create it.

### 3. Add the GitHub secrets

The Deploy job runs in the `production` environment of the repository, and only from `main`. In the GitHub repository, open Settings, then Environments, and create `production` (GitHub also creates it on the first deploy). Limit its deployment branches to `main`, then add two environment secrets there, so no workflow of another branch can read them:

| Secret                  | Value                                                          |
| ----------------------- | -------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | The token from step 2                                          |
| `CLOUDFLARE_ACCOUNT_ID` | The account identifier shown on the Workers and Pages overview |

The Backup and Daily run check workflows use the same environment and secrets. The next push to `main`, or a manual run of the Deploy workflow, creates the `knockdown` D1 database if it does not exist, applies the migrations, and deploys the Worker to `knockdown.<your-subdomain>.workers.dev`.

### 4. Protect the Worker with Cloudflare Access

Until this step is done, the app opens without a Google sign-in, the Worker refuses every API call with status 401, and the app shows only a panel that asks the person to sign in. That is on purpose.

1. In the dashboard, open Workers and Pages, then the `knockdown` Worker, then Settings, then Domains and Routes.
2. Turn on Cloudflare Access for the `workers.dev` route. Cloudflare creates an Access application for it.
3. Open Zero Trust, then Access, then Applications, and edit that application.
4. In the policy, use the Allow action with the Everyone rule. Access then only proves the e-mail, and the list in Knockdown decides who enters (D-110). Before step 5 below is done and deployed, keep only the e-mail addresses of the group in the policy.
5. Sign-in is with Google only (D-50). In Google Cloud, create an OAuth client of the Web application type, with the team domain as the JavaScript origin and `https://<team>.cloudflareaccess.com/cdn-cgi/access/callback` as the redirect URI. Publish the app, so any Google account reaches the sign-in. While the consent screen is in testing, Google refuses every account that is not one of its test users, even one in the Knockdown list.

   In Zero Trust, add Google under Integrations, then Identity providers, with that client's ID and secret. In the application's login methods, keep only Google and turn on Instant Auth, so the sign-in goes straight to Google. Cloudflare's [Google guide](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/google/) has the details.

   Google only lets you publish the app with a home page and a privacy policy that open without a sign-in (D-111). In the Access application, open Destinations, then Manage public paths, and add `/site/*` and `/favicon.svg` for the `workers.dev` hostname.

   In the Google branding page, add `<your-subdomain>.workers.dev` as an authorized domain, `https://knockdown.<your-subdomain>.workers.dev/site/about` as the home page, and `https://knockdown.<your-subdomain>.workers.dev/site/privacy` as the privacy policy.

6. Copy the Application Audience (AUD) tag from the application overview.
7. Copy the team domain, which looks like `https://<team>.cloudflareaccess.com`, from Zero Trust settings.

### 5. Add the GitHub variables

In Settings, then Secrets and variables, then Actions, open the Variables tab and add:

| Variable             | Value                                        |
| -------------------- | -------------------------------------------- |
| `ACCESS_AUDIENCE`    | The AUD tag from step 4                      |
| `ACCESS_TEAM_DOMAIN` | The team domain from step 4, with `https://` |

In the Secrets tab of the same page, add `ACCESS_ADMINISTRATORS` with the e-mail of each person who manages the access, separated by commas. They always enter, and only they see "Acesso ao sistema" in the account menu.

Run the Deploy workflow again. From then on, only those people and the e-mails in the list can use Knockdown.

## Deployment

Every push to `main` runs the CI workflow. When CI passes, the Deploy workflow runs `pnpm run deploy`, which:

1. Skips with a notice when the Cloudflare secrets are missing.
2. Finds the `knockdown` D1 database, or creates it in Eastern North America (D-48).
3. Writes `wrangler.deploy.json` with the database identifier, the Access variables, and the other variables of `wrangler.json`.
4. Builds the assets, so a broken build stops before the database changes.
5. Prints the time just before the migrations, the restore point for Time Travel.
6. Applies the migrations in `migrations` to the remote database and prints what it applied.
7. Deploys the Worker.

A failed migration stops the deploy before the Worker changes. A new migration only adds tables, columns, and indexes, and a check refuses one that renames or drops a column or a table: the old Worker keeps running between the migration and the deploy, and a rename would break it. Remove an old column in a later release, once no deployed Worker reads it.

A push to `main` applies every migration in the folder, so each one has its fingerprint in `source/checks/applied-migrations.ts`, and the check refuses a migration without one or one whose text changed after it was recorded. The check prints the line to add for a new migration. A fix to an applied migration goes in a new one.

## Automatic merge

The Merge pull requests workflow squash merges the oldest pull request that is ready, one at a time, and that merge deploys to production like any other.

A pull request is ready when it is not a draft, comes from a branch of this repository, does not conflict with `main`, passed every check, has no open review comment, and CI passed on the current commit of `main`. A title that starts with `revert` waits for a person. The [toolkit](https://github.com/rafaelss95/toolkit#automatic-merge) has the full rules.

To hold a pull request, convert it to a draft.

The workflow merges with the repository secret `TOOLKIT_TOKEN`, a fine-grained token of the owner, only for this repository, with permission to read and write contents. Without it the workflow only lists what is ready.

## Rollback

- Code: in the Cloudflare dashboard, open the Worker, then Deployments, and roll back to the previous version, or run `pnpm exec wrangler rollback`. Migrations that only add things leave the previous Worker working.
- Data: the deploy log prints the time just before its migrations. With `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set, run `pnpm run database:restore --timestamp=<time>` with that time or any other moment in the window, or `--bookmark=<bookmark>` with a bookmark from the dashboard. The script finds the real database, as the deploy does, and asks before it overwrites it. The window is 7 days on the Workers Free plan and 30 on Workers Paid.

The Worker runs near `aws:us-east-1`, next to the database, instead of near the visitor (D-48).

## Day-to-day care

- Add a member: add the e-mail under "Acesso ao sistema" in the account menu, then invite the same e-mail in Knockdown under Members.
- Remove a person: remove the e-mail under "Acesso ao sistema", which holds from the next request, then remove the person from each group under Members, so the daily summary stops too.
- Deleted account: a person deletes their own account from the account menu. The name stays in the history with a deleted mark, the e-mail leaves the account, and the groups with nobody else are deleted. The last admin of a group with other members must first make someone else admin. Remove the e-mail under "Acesso ao sistema" too, or the person can sign in again and starts a new, empty account.
- Import lots: download the state list on the CAIXA site and upload it under Import. Once a week is enough. The browser sends the list in parts of 100 lines, and the result lists every row Knockdown could not read, with the reason. If an import stops, the parts already sent stay saved, and sending the same file again finishes it without repeating lots.
- Auction week: from seven days before an auction stage, a critical task asks the bidder to open the notice and save the sale terms again, even when nothing changed.
- Pilot: the Members page shows the pilot metrics of the requirements, from the triage speed to the bids above the ceiling.
- Daily job: the cron trigger runs at 06:00 Brazil time and logs what it did as activities of the group: the cards it checked and moved, the worthwhile lots, the e-mails sent, and one entry per state that says whether the CAIXA list could be downloaded without an upload. At 07:00 the Daily run check workflow counts the groups without a run that day.

  When one is missing, the workflow fails and opens an issue labeled `daily-run`, or comments on the one still open, so GitHub e-mails the repository owner. The Worker logs then show `daily-run-failed` with the group and the error. Close the issue once the run works again.

- Assumptions: the Members page holds the group assumptions. Each lot uses them for every input nobody typed, and the verdict follows them.
- Backups: D1 keeps a point-in-time history for 7 days on the Workers Free plan and 30 on Workers Paid. Restore as described in [Rollback](#rollback). Every Sunday at 03:00 Brazil time the Backup workflow also exports the whole database to the private R2 bucket `knockdown-backups`, as `weekly/week-<n>.sql.gz` in slots that rotate and `monthly/month-<mm>.sql.gz` with the latest export of each month, so the bucket holds about two months of weeks and a year of months.

  The workflow then downloads the weekly file, imports it into a temporary D1 database named `knockdown-restore-check`, compares the row count of every table with production before and after the export, and deletes the temporary database. Above 20,000 rows it skips that check, since the import counts against the 100,000 rows written a day of the Free plan and production would stop writing for the rest of the day past it.

  A failed backup or restore check opens an issue labeled `backup`. To restore an export, download it from the bucket, unzip it, create a new D1 database, and run `pnpm exec wrangler d1 execute <name> --remote --file=<file>` on it before pointing the Worker at it.

  GitHub turns off scheduled workflows after 60 days without activity in the repository, so run either workflow by hand from the Actions tab once in a while if the repository goes quiet.

- Logs: Workers observability is on. Open the Worker in the dashboard, then Logs.

## Daily summary by e-mail

The daily summary is always on the lot list. To also receive it by e-mail, on the Free plan:

1. Add a domain you own to Cloudflare, with Cloudflare DNS, and turn on Email Routing for it.
2. Under Email Routing, then Destination addresses, add the e-mail of every member and have each one open the verification e-mail.
3. Add a `send_email` binding named `DIGEST_EMAIL` to `wrangler.json`, with `allowed_destination_addresses` listing those addresses.
4. Add the variables `DIGEST_SENDER`, an address on that domain such as `knockdown@example.com`, and `APPLICATION_URL`, the address of the Worker, to `vars` in `wrangler.json`.

Sending to verified addresses costs nothing on any plan. A member whose address is not verified is skipped, and the daily job entry counts the e-mails sent. The same binding sends group invitations. An invitation to an address that is not verified shows on the group page as an e-mail that came back, so add the address to the verified list before inviting.

## Plan limits

Knockdown starts on the Workers Free plan, which allows 10 milliseconds of CPU time and 50 D1 queries per request. The import fits because the browser sends a state list in parts of 100 lines (D-49). The lot list, the funnel, and the daily job judge every lot of the group on each run, so a group that follows many hundreds of lots can pass the CPU limit.

The number of D1 queries never depends on the number of lots (D-46, D-47), a request reads each record once (D-105) and asks for its records together (D-107), and a `db.batch()` counts as one query. Measured in the tests with 50 lots: a part of an import needs 5, the end of an import 3, the lot page 3, a vote 9, a cost line 8, and a move of 50 lots 5.

When an API call answers with Cloudflare error 1102, or the Worker's Logs report that it exceeded the CPU limit, turn on Workers Paid (US$ 5 per month) in the dashboard under Workers and Pages, then Plans. The paid plan allows 30 seconds of CPU time and 1,000 D1 queries per request. Nothing else changes.

## Lockfile

`pnpm-lock.yaml` pins every package version. Run `pnpm install` after changing a dependency and commit the new lockfile.
