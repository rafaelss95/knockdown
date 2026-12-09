# Operations

This guide covers local development, the one-time Cloudflare setup, deployment, and day-to-day care. The reasons behind each choice are in [decisions.md](decisions.md).

## Local development

1. Install Node 22.23.5, the version in `.node-version`.
2. Run `npm ci`.
3. Copy `.dev.vars.example` to `.dev.vars`. It turns on the development sign-in for `localhost` with the e-mail it names.
4. Run `npm run database:migrate` to create the local D1 database.
5. Run `npm run dev` and open `http://localhost:8787`.

`npm run dev` builds the style sheet and the browser module into `dist` before Wrangler starts. The development sign-in only works on `localhost`, and the deployed Worker always uses Cloudflare Access.

## One-time Cloudflare setup

### 1. Turn on the Workers Paid plan

In the dashboard, open Workers and Pages, then Plans, and choose the paid plan (US$ 5 per month). The Free plan stops a request after 10 milliseconds of CPU time, which is too little to import a state list. See [Plan limits](#plan-limits).

### 2. Create the API token

1. Open the Cloudflare dashboard, then My Profile, then API Tokens, then Create Token.
2. Start from the "Edit Cloudflare Workers" template.
3. Add the permission Account, D1, Edit.
4. Limit the token to your account and create it.

### 3. Add the GitHub secrets

In the GitHub repository, open Settings, then Secrets and variables, then Actions, and add two repository secrets:

| Secret                  | Value                                                          |
| ----------------------- | -------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | The token from step 2                                          |
| `CLOUDFLARE_ACCOUNT_ID` | The account identifier shown on the Workers and Pages overview |

The next push to `main`, or a manual run of the Deploy workflow, creates the `knockdown` D1 database if it does not exist, applies the migrations, and deploys the Worker to `knockdown.<your-subdomain>.workers.dev`.

### 4. Protect the Worker with Cloudflare Access

Until this step is done, the deployed Worker refuses every request with status 401. That is on purpose.

1. In the dashboard, open Workers and Pages, then the `knockdown` Worker, then Settings, then Domains and Routes.
2. Turn on Cloudflare Access for the `workers.dev` route. Cloudflare creates an Access application for it.
3. Open Zero Trust, then Access, then Applications, and edit that application.
4. In the policy, allow only the e-mail addresses of the group.
5. Under Authentication, allow Google and the one-time PIN.
6. Copy the Application Audience (AUD) tag from the application overview.
7. Copy the team domain, which looks like `https://<team>.cloudflareaccess.com`, from Zero Trust settings.

### 5. Add the GitHub variables

In Settings, then Secrets and variables, then Actions, open the Variables tab and add:

| Variable             | Value                                        |
| -------------------- | -------------------------------------------- |
| `ACCESS_AUDIENCE`    | The AUD tag from step 4                      |
| `ACCESS_TEAM_DOMAIN` | The team domain from step 4, with `https://` |

Run the Deploy workflow again. From then on, only the people in the Access policy can open Knockdown.

## Deployment

Every push to `main` runs the CI workflow. When CI passes, the Deploy workflow runs `npm run deploy`, which:

1. Skips with a notice when the Cloudflare secrets are missing.
2. Finds the `knockdown` D1 database, or creates it in Eastern North America (D-48).
3. Writes `wrangler.deploy.json` with the database identifier and the Access variables.
4. Applies the migrations in `migrations` to the remote database.
5. Builds the assets and deploys the Worker.

A failed migration stops the deploy before the Worker changes.

The Worker runs near `aws:us-east-1`, next to the database, instead of near the visitor (D-48).

## Day-to-day care

- Add a member: add the e-mail to the Access policy, then add the same e-mail in Knockdown under Members.
- Import lots: download the state list on the CAIXA site and upload it under Import. Once a week is enough. The result lists every row Knockdown could not read, with the reason, and an import that fails saves nothing.
- Auction week: from seven days before an auction stage, a critical task asks the bidder to open the notice and save the sale terms again, even when nothing changed.
- Pilot: the Members page shows the pilot metrics of the requirements, from the triage speed to the bids above the ceiling.
- Daily job: the cron trigger runs at 06:00 Brazil time and logs what it did in "What changed".
- Backups: D1 keeps a point-in-time history. Restore with `npx wrangler d1 time-travel restore knockdown --timestamp=<time>`.
- Logs: Workers observability is on. Open the Worker in the dashboard, then Logs.

## Plan limits

Knockdown needs the Workers Paid plan (US$ 5 per month), turned on in step 1 of the setup. The Free plan allows 10 milliseconds of CPU time per request, and importing a state list or analyzing a few hundred lots can take longer than that.

The number of D1 queries never depends on the number of lots (D-46, D-47). Measured with about 1,000 lots: an import of 1,000 new lots needs 9 queries, the lot list 14, My bids 4, the daily job 18, and a lot page 30.

The paid plan allows 1,000 D1 queries per request and 30 seconds of CPU time. Errors from these limits appear under the Worker's Metrics and Logs.

## Lockfile

`package-lock.json` pins the same package versions as the atelier repository. Run `npm install` after changing a dependency and commit the new lockfile.
