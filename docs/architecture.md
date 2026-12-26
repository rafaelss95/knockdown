# Architecture

Knockdown is one Cloudflare Worker with a D1 database, built with Clean Architecture. This document describes the layers, the modules, the data, the request flows, security, testing, and deployment. The reasons behind each choice are in [decisions.md](decisions.md).

## Overview

```mermaid
flowchart LR
  person[Member on a phone or laptop] --> access[Cloudflare Access]
  access --> worker[Knockdown Worker]
  worker --> database[(D1)]
  cron[Daily cron trigger] --> worker
  github[GitHub Actions] -->|deploy and migrate| worker
```

Cloudflare Access stands in front of the whole host and signs people in. Cloudflare serves the React app as static files without running the Worker (D-44). The Worker verifies the Access token again, answers the JSON API under `/api`, and runs the daily job. D1 stores everything.

## Layers

```text
source/
  domain/          pure rules: money, scenarios, ceilings, groups, votes, funnel, diligence
  application/     use cases and the ports they need
  adapters/        D1 repositories, Access identity, the JSON API, CAIXA list reader
  infrastructure/  Worker entry, composition root, Cloudflare binding types
  client/          the React app: routes, features, the design system, copy, formats, and API calls
  contract/        the JSON shapes, endpoints, and request parsers that the API and the app share
  checks/          repository guardrails, never shipped
```

The dependency rule points inward. `source/checks/architecture-rules.ts` fails the build when a file imports a layer it may not depend on.

| Layer          | Depends on                        | Knows about                                |
| -------------- | --------------------------------- | ------------------------------------------ |
| domain         | Valibot                           | Business rules and their data types        |
| application    | domain and Valibot                | What the product does, through ports       |
| adapters       | application, contract, and domain | SQL, HTTP, JSON, the Access token, CSV     |
| infrastructure | adapters, application, and domain | The Worker runtime and its bindings        |
| client         | contract, domain types, and React | The browser DOM and the screens of the app |
| contract       | application and domain            | The JSON shapes of the API                 |

## Domain

Every domain module is a set of pure functions over named types. Nothing in the domain reads the clock, the network, or a random source.

| Module            | Responsibility                                                                        |
| ----------------- | ------------------------------------------------------------------------------------- |
| `money.ts`        | Cents and basis points, half-up percentages, ratios, and the largest remainder split  |
| `bisection.ts`    | The largest integer that satisfies a monotonic condition                              |
| `evidence.ts`     | Evidence classes and evidenced values                                                 |
| `cost-line.ts`    | Cost line kinds, groups, timing, and the amount of a line for a bid and a sale price  |
| `scenario.ts`     | Scenario drafts, missing inputs, and the evaluation of a complete scenario            |
| `ceiling.ts`      | The return ceiling and the break-even points                                          |
| `sensitivity.ts`  | Results across sale prices and months                                                 |
| `verdict.ts`      | The verdict of a lot at its minimum price and the largest bid for the target          |
| `neighborhood.ts` | The appraisal per square meter of a lot and the median of its neighborhood            |
| `group.ts`        | Share weights, splits, cash before sale, shortfalls, the pocket ceiling and bid limit |
| `decision.ts`     | Decision rules and vote tallies                                                       |
| `funnel.ts`       | Funnel columns, entry rules, automatic moves, and manual move checks                  |
| `diligence.ts`    | Sale types and the checklist for each one                                             |
| `review.ts`       | Professions, the assumptions each one reviews, and the reviews a lot still needs      |
| `debt.ts`         | Debt lines, their totals, the payer hypothesis, and the debts the buyer pays          |
| `calendar.ts`     | Calendar date checks                                                                  |
| `sale-terms.ts`   | Auction stages, financing and FGTS acceptance, declared occupancy, and their checks   |
| `lot-evidence.ts` | The history and the evidence of each lot value, and the checks on a recorded value    |
| `lot.ts`          | Lot fields, saved search matching, and the comparison between two versions of a lot   |
| `bid.ts`          | Bid statuses, allowed status changes, and the ceiling alert                           |

## Application

A use case is a function that receives its ports and its input and returns a result. Ports are named types of functions. The use cases never import an adapter.

| Use case                                              | What it does                                                                      |
| ----------------------------------------------------- | --------------------------------------------------------------------------------- |
| `importListPart` and `finishListImport`               | Record new lots and versions from a list in parts, and log the activity           |
| `createOpportunity`                                   | Records a lot typed by a member                                                   |
| `listOpportunities`                                   | Builds the list and the funnel for a person, and `filterOpportunities` narrows it |
| `importHistory`                                       | Lists the kept files and the latest imports of a group                            |
| `showLot`                                             | Evaluates the scenario, the ceiling, the break-even points, and the group plan    |
| `saveScenarioInputs` and `saveCostLine`               | Record the sale price, months, target profit, planned bid, and each cost line     |
| `acceptInvitation`, `createGroup`, and `inviteMember` | Start a group and add its members                                                 |
| `saveAssumptions`                                     | Records the group assumptions that fill every input nobody typed on a lot         |
| `settleTriage`                                        | Applies the verdict moves of the triage columns right after an import or a change |
| `buildDigest`                                         | Builds the daily summary from the analyses of a group                             |
| `joinDeal` and `updateDealMember`                     | Join a deal and record each member's role, typed share, and maximum contribution  |
| `castVote`                                            | Records a vote and moves the card when the rule passes                            |
| `recordBid`                                           | Records a bid with its stage, deposit, payment method, and the ceiling alert      |
| `groupBids`                                           | Lists the bids of a group with the bidder and the person's own share              |
| `recordReview`                                        | Records a professional review and the assumptions it covers                       |
| `recordDebt`                                          | Records a debt line and recalculates the cost of the debts the buyer pays         |
| `recordLotField`                                      | Records a new version of a lot value with its evidence class and source           |
| `saveSaleTerms`                                       | Records the auction stages and the other sale terms of a lot with their source    |
| `simulateGroup`                                       | Computes the group plan for another share mode or set of contributions            |
| `undoAutomaticMove`                                   | Returns a card to its previous column and holds it there                          |
| `runDailyJob`                                         | Re-evaluates funnel rules and deadlines and logs what changed                     |
| `groupPilotMetrics`                                   | Measures the pilot from the triage moves, the scenarios, and the bids             |

| Port               | Implemented by                        |
| ------------------ | ------------------------------------- |
| Repositories       | `source/adapters/database/*.ts` on D1 |
| `Clock`            | `source/infrastructure/worker.ts`     |
| `IdentifierSource` | `crypto.randomUUID` in the Worker     |
| `ActivityLog`      | A D1 repository                       |

Before it evaluates a lot, `judgeRecords` in `lot-judgment.ts` fills every missing input from the group assumptions with `assumedScenario` in `assumptions.ts`, and then judges the lot with `judgeLot` (D-28, D-29). The records come from `lot-records.ts`, which reads each table once.

The lot list and the funnel call `judgeRecords` for each lot over `listedRecordsOfGroup`, which reads for the whole group only the tables a verdict needs, and `listed-lots.ts` keeps only what each screen shows (D-106).

The moves of cards and the daily job read `lotRecordsOfGroup`, which adds the remaining tables, and call `settlingAnalysis`, which adds the tasks and the stages a move depends on. The lot page calls `analyzeOpportunity`, which reads one lot and builds the whole analysis (D-46). Both take the tasks and the missing answers from `open-work.ts`, so a card never moves by a rule the page does not show.

Every use case that changes data a member typed also adds an activity through `memberActivity` or `groupActivity` in `audit.ts`, with the author, the time, and the values it recorded or removed (D-19).

## Adapters

- `adapters/database`: one repository per aggregate, plain SQL with bound parameters, and a `Database` type that matches the D1 API so tests can run on SQLite. `gathered-database.ts` sends the reads of one step as one batch (D-107). `import-repository.ts` writes a whole import in one batch and passes the rows of each table as one JSON value to `json_each` (D-47).
- `adapters/access`: verifies the `Cf-Access-Jwt-Assertion` token with the team's public keys and returns the e-mail.
- `adapters/http`: the router, the reader of the list parts, the costs CSV, and responses with the security headers.
- `adapters/http/api`: the JSON API under `/api` (D-64). It checks the session and the origin, calls the use cases, reads JSON bodies with amounts in cents and rates in basis points, and answers errors as `{ problems }` with problem codes. Its shapes live in `source/contract`. Each POST endpoint in `contract/endpoints.ts` names the parser in `contract/requests.ts` that reads its body.

  The Worker reads every body through that parser, and the client runs the same parser on the body it is about to send, so a malformed request stops in the browser with the problems the API would have answered. Each endpoint also picks the Valibot schema of its answer from `contract/answer-schemas.ts`, which gathers the schemas from the modules that own each type.

  The client loads that map on demand and reads every answer through `answerFrom`, so an answer of another shape fails with `outdated-page` instead of reaching a screen (D-100). Only the CAIXA list parts and their finish carry their own reader in `adapters/http/list-parts.ts`.

- `adapters/caixa`: reads the CAIXA state list into lots. The column names and the list address of that external format live in `caixa-format.ts`. `caixa-download.ts` checks whether a plain request returns the list.
- `adapters/email`: writes the daily summary as an e-mail and sends it through the Cloudflare `send_email` binding, or sends nothing when the binding is missing.

## Infrastructure

`source/infrastructure/worker.ts` is the Worker entry. It exports `fetch` and `scheduled`, builds the ports from the bindings in the composition root, and passes them to the adapters. `source/infrastructure/cloudflare.ts` declares the small part of the Cloudflare runtime types the Worker uses, so the Worker has no type dependency.

## Client

`source/client` is the React 19 app that Vite builds into `dist` (D-77). `router.tsx` names the routes, and `screen-start.ts` asks for the script and the data of the first screen before React renders (D-108). Each feature lives in `features/<name>`, with its screen and the components only it uses, and `features/shell` holds the layout, the navigation, and the theme. Components that more than one feature needs but that still speak of lots live in `features/common`.

Agnostic components live in `design-system` and know nothing of auctions. A feature composes only those components, with no native tag and no class of its own, and imports no other feature except `features/common`. Inside the design system, the primitives (typography, layout, lists, links, buttons, and fields) own the native tags, and every other part is built from them.

The controls in `design-system` build on Base UI, which brings the behavior without styles, and Motion animates what CSS cannot, such as a list that reorders. Each screen reads its view through `api`, and each action answers the new view, so a screen needs no second request. All visible text comes from `copy.ts` and the `texts` folder, in Brazilian Portuguese (D-61), and `format.ts` writes money, dates, and percentages.

The address is the source of truth of the app (D-102). The route, the filters, the order, and an open dialog live in the address, and a screen reads them from it. A change of filter or a click that opens a dialog changes the address, and the screen follows.

A component keeps state of its own only for what is not worth a link, such as the choices of a list before it closes or the text being typed. So a person can copy the address and send it, and whoever opens it sees the same screen with the same dialog open.

The lots screen and the funnel draw as little as they can (D-109). A card or a table row takes plain values and callbacks that stay the same, so it is drawn again only when its own lot or its own choice changes. The first lots of a result show before the rest, and the rest follows without blocking the screen. The list that waits lives in a component that mounts with the loaded result, so a lot of the old filter never stays on the screen.

A call that answers 401, or an Access redirect, reloads the page so Access can sign the person in again, without showing the end of the session first. Only when the page already reloaded in the last 30 seconds does the screen show the sign-in panel. Any other failure shows a panel with a button that tries again.

## Requests

```mermaid
sequenceDiagram
  participant Browser
  participant Access as Cloudflare Access
  participant Assets as Static files
  participant Worker
  participant D1
  Browser->>Access: GET /groups/:groupId
  Access->>Assets: request with the Access cookie
  Assets-->>Browser: the app
  Browser->>Access: GET /api/groups/:groupId
  Access->>Worker: request with Cf-Access-Jwt-Assertion
  Worker->>Worker: verify token, find or create the person
  Worker->>D1: read the group's opportunities
  Worker-->>Browser: JSON view
```

A change follows the same path with a JSON body, plus the same-origin check, and answers with the new view. The ruler asks `GET /api/opportunities/{id}/simulation?bid=` for the figures and the ruler geometry. The import screen posts each part of a state list to `POST /api/groups/{id}/import/parts` and ends with `POST /api/groups/{id}/import/finish`, which answers with the result (D-49).

## Daily job

The cron trigger `0 9 * * *` runs at 06:00 Brazil time. The job reads every group with one query per table (D-46), applies the funnel entry rules, moves the cards whose rule passed, counts the critical tasks, including the fresh check of the sale terms in the week of an auction, and writes one activity per move plus one summary.

## Data

The schema lives in `migrations`. Every table has an integer primary key or a text identifier, and every change table has `created_at` and `created_by`.

| Table                  | Purpose                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `people`               | People seen through Access                                                               |
| `purchase_groups`      | Standing groups of partners with their saved search                                      |
| `memberships`          | Who belongs to each group, in join order                                                 |
| `decision_rules`       | The rule each group chose for a decision subject                                         |
| `opportunities`        | Lots with their fields, links, deal terms, funnel column, and hold                       |
| `lot_versions`         | Every version of a lot with the changed fields and the file it came from                 |
| `lot_field_records`    | Each version of a lot value a member recorded, with its evidence                         |
| `sale_terms`           | The auction stages and the other sale terms of each lot with their source                |
| `sale_terms_versions`  | Every version of the sale terms with its author and time                                 |
| `scenarios`            | Sale price with its evidence, months, target profit, and planned bid                     |
| `cost_lines`           | The lines of each scenario with their evidence                                           |
| `checklist_answers`    | The status, note, and source of each diligence item of a lot                             |
| `debts`                | Debt lines with the year, amounts, status, payer hypothesis, and source                  |
| `professional_reviews` | Reviews with the professional, registration, date, scope, and subjects                   |
| `deal_members`         | The members of each deal with role, maximum contribution, and share                      |
| `votes`                | Every vote with the rule in force                                                        |
| `bids`                 | Bids with their stage, deposit, payment method, and the ceiling and profit when recorded |
| `activities`           | The notifications, the import results, and the audit trail                               |

Tasks are not stored. They are derived from the data on every read, so they can never go stale.

## Security

- Access signs people in. The Worker verifies the token signature with RS256 and the team's JSON web key set, the audience tag, the issuer, and the expiry. Each Worker instance builds the check once and keeps the key set for one hour, reads it again at most once a minute when a token names a key it does not know, and answers 503 in JSON when the key set cannot be read.
- A person only reaches the opportunities of the groups they belong to. Before any handler runs, the API checks the membership for each `:groupId` and `:opportunityId` of the path, every use case checks it again through `requireGroup` or `requireOpportunity`, and a test calls every group and lot endpoint as a person outside the group and expects a 404 with no data changed.
- A request that changes data must carry an `Origin` equal to the Worker's origin.
- Pages send `Content-Security-Policy: default-src 'self'` with images also allowed from `venda-imoveis.caixa.gov.br` for the lot photos, `Referrer-Policy: same-origin`, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY`.
- Every value placed in HTML is escaped. SQL uses bound parameters only.
- The cost sheet file puts an apostrophe before a typed label or source that starts with `=`, `+`, `-`, `@`, a tab, or a carriage return, so a spreadsheet shows it as text instead of running it as a formula.

## Testing

| Level          | Where               | How                                                                   |
| -------------- | ------------------- | --------------------------------------------------------------------- |
| Domain         | `tests/domain`      | Pure functions with the PRD examples reproduced to the cent           |
| Application    | `tests/application` | Use cases with in-memory ports                                        |
| Database       | `tests/adapters`    | Repositories on `node:sqlite` behind the D1 shaped `Database` type    |
| HTTP and views | `tests/adapters`    | Requests through the router, and rendered pages through markup checks |
| Performance    | `tests/adapters`    | The list, the funnel, and My bids of 500 lots render under 300 ms     |
| Guardrails     | `tests/checks`      | Every source check, the layer rule, and the contrast of the themes    |

Vitest fails under 90% coverage of `source`. Query counts are tested too: the reads of a group and a whole import must take the same number of queries for 2 lots and for 7 (D-46, D-47).

## Deployment

```mermaid
flowchart LR
  push[Push to main] --> ci[CI workflow]
  ci -->|success| deploy[Deploy workflow]
  deploy --> provision[Create missing D1 database]
  provision --> migrate[Apply migrations]
  migrate --> publish[wrangler deploy]
```

`scripts/deploy.ts` runs in the deploy workflow. It skips with a notice when the Cloudflare secrets are missing. Otherwise it finds or creates the `knockdown` D1 database, writes `wrangler.deploy.json` with the database identifier and the Access variables, applies the migrations, and deploys. The steps for the owner are in [operations.md](operations.md).
