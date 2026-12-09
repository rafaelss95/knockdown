# Knockdown

Knockdown helps a small group of partners find Brazilian real estate auction lots, check the evidence behind each one, agree on a bid ceiling, and split a purchase between the people who fund it.

The product is described in [docs/product-requirements.md](docs/product-requirements.md). Every product and technical decision is recorded in [docs/decisions.md](docs/decisions.md). The system design is in [docs/architecture.md](docs/architecture.md), and the delivery order is in [docs/implementation-plan.md](docs/implementation-plan.md). Brazilian terms and their English names are in [docs/glossary.md](docs/glossary.md). Setup and deployment steps are in [docs/operations.md](docs/operations.md). The move of the screens to Solid 2.0 follows [docs/solid-migration.md](docs/solid-migration.md).

## Stack

- One Cloudflare Worker serves the pages, the JSON endpoints, and the scheduled jobs.
- Cloudflare D1 stores the data. Migrations live in `migrations`.
- Cloudflare Access signs people in. The Worker verifies the Access token on every request.
- GitHub Actions checks every change and deploys `main`.

## Development

Use Node 22.23.5, as pinned in `.node-version`.

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run database:migrate
npm run check
npm run dev
```

The copied `.dev.vars` turns on the development sign-in for `localhost`, and `npm run database:migrate` creates the local database. Open `http://localhost:8787` once Wrangler starts. The Solid app that replaces the pages answers under `/app/` until the cutover. [docs/operations.md](docs/operations.md) explains each step.

`npm run check` runs every guardrail described in [docs/coding-standards.md](docs/coding-standards.md). Read [AGENTS.md](AGENTS.md) before changing the code.

## Commit types

<!-- sort:commit-types -->

- build
- ci
- docs
- feat
- fix
- perf
- refactor
- revert
- style
- test

<!-- /sort:commit-types -->
