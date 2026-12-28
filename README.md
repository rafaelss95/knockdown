# Knockdown

Knockdown helps a small group of partners find Brazilian real estate auction lots, check the evidence behind each one, agree on a bid ceiling, and split a purchase between the people who fund it.

The product is described in [docs/product-requirements.md](docs/product-requirements.md). Every product and technical decision is recorded in [docs/decisions.md](docs/decisions.md). The system design is in [docs/architecture.md](docs/architecture.md), and the delivery order is in [docs/implementation-plan.md](docs/implementation-plan.md).

Brazilian terms and their English names are in [docs/glossary.md](docs/glossary.md). Setup and deployment steps are in [docs/operations.md](docs/operations.md). The screens are a React app (D-77), and [docs/solid-migration.md](docs/solid-migration.md) records their earlier move to Solid 2.0.

## Stack

- One Cloudflare Worker serves the pages, the JSON endpoints, and the scheduled jobs.
- Cloudflare D1 stores the data. Migrations live in `migrations`.
- Cloudflare Access signs people in. The Worker verifies the Access token on every request and lets in only the e-mails of its own list.
- GitHub Actions checks every change, and Cloudflare Workers Builds deploys `main` and a Preview of every other branch.

## Development

Use Node 22.23.5, as pinned in `.node-version`, and pnpm 10.28.0, as pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
cp .dev.vars.example .dev.vars
pnpm run database:migrate
pnpm run check
pnpm run dev
```

The copied `.dev.vars` turns on the development sign-in for `localhost`, and `pnpm run database:migrate` creates the local database. Open `http://localhost:8787` once Wrangler starts. [docs/operations.md](docs/operations.md) explains each step.

`pnpm run check` runs every guardrail described in [docs/coding-standards.md](docs/coding-standards.md). Read [AGENTS.md](AGENTS.md) before changing the code.

## Pull request title types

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
