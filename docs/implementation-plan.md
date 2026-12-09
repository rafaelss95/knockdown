# Implementation plan

The plan delivers [product-requirements.md](product-requirements.md) in milestones. Each milestone ends with `npm run check` green on `main`, which deploys it. A task is done when its acceptance check is a passing test. The status column is updated in the same commit that finishes the task.

## M0 Foundation

| Task                                                             | Acceptance                                                   | Status |
| ---------------------------------------------------------------- | ------------------------------------------------------------ | ------ |
| Port the atelier guardrails with tests                           | `npm run check:source`, `check:sorted`, and their tests pass | Done   |
| Add the layer dependency check                                   | `tests/checks/architecture-rules.test.ts` passes             | Done   |
| CI on pull requests and on `main`                                | The CI workflow runs every check                             | Done   |
| Pin the development dependencies with a lockfile                 | `npm ci` succeeds in CI                                      | Done   |
| Record decisions, requirements, architecture, plan, and glossary | The documents exist and pass the language check              | Done   |

## M1 Domain

| Task                                                             | Acceptance                                                                  | Status |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| `money.ts`: half-up percentages, ratios, largest remainder split | Splits add up to the total for any amount and weights                       |        |
| `bisection.ts`                                                   | Finds the boundary of any monotonic condition over integers                 |        |
| `evidence.ts` and `cost-line.ts`                                 | Each line kind gives the amount of section 7.1 of the requirements          |        |
| `scenario.ts`                                                    | The reference example gives R$ 112,130.89, R$ 22,869.11, 20.40%, and 29.11% |        |
| `ceiling.ts`                                                     | The reference example gives R$ 101,425.89, 16.94%, and 68.12%               |        |
| `sensitivity.ts`                                                 | Rows at 80%, 90%, 100%, and 110% of the sale price                          |        |
| `group.ts`                                                       | The group example of section 7.6 to the cent, including four members        |        |
| `decision.ts`                                                    | Everyone, majority of people, and majority of shares, with ties left open   |        |
| `board.ts`                                                       | Every entry rule of FR-21 and the manual move checks                        |        |
| `diligence.ts`                                                   | A checklist per sale type with lawyer flags                                 |        |
| `lot.ts`                                                         | Saved search matching and version comparison of FR-01, FR-02, and FR-06     |        |
| `bid.ts`                                                         | Allowed status changes and the ceiling alert of FR-22                       |        |

## M2 Database

| Task                                                            | Acceptance                                               | Status |
| --------------------------------------------------------------- | -------------------------------------------------------- | ------ |
| Initial migration with every table of the architecture          | Applies on an empty SQLite database in the tests         |        |
| D1 shaped `Database` type and the SQLite test harness           | The same repository code runs on D1 and on `node:sqlite` |        |
| Repositories for people, groups, opportunities, and versions    | Round trips keep every field, and history is append-only |        |
| Repositories for scenarios, cost lines, votes, bids, activities | Queries only return rows of the person's groups          |        |

## M3 Application

| Task                                      | Acceptance                                                       | Status |
| ----------------------------------------- | ---------------------------------------------------------------- | ------ |
| `importLots`                              | FR-02 checks, including the second import that creates nothing   |        |
| `createOpportunity` and evidence versions | FR-03 and FR-05 checks                                           |        |
| `saveScenario` and `showLot`              | FR-10 to FR-14 checks through the use case                       |        |
| `manageGroup`                             | FR-16 to FR-18 checks                                            |        |
| `castVote`                                | FR-19 and FR-20 checks, with the automatic move and its activity |        |
| `recordBid`                               | FR-22 checks, including undo                                     |        |
| `runDailyJob`                             | FR-21 and FR-23 checks                                           |        |

## M4 Web

| Task                                                            | Acceptance                                                 | Status |
| --------------------------------------------------------------- | ---------------------------------------------------------- | ------ |
| Access token verification                                       | FR-24 checks with signed test tokens                       |        |
| Router, same-origin check, and security headers                 | Unknown routes give 404 and cross-origin posts give 403    |        |
| Style sheet from the sober direction with both themes           | The CSS guardrails pass and both themes define every token |        |
| Opportunities and board pages                                   | Rendered markup passes the view checks                     |        |
| Lot page with the deal ruler, form fallback, and browser module | FR-15 checks through the router                            |        |
| Group, import, bids, and dossier pages                          | FR-16, FR-02, FR-22, and FR-28 checks through the router   |        |

## M5 Deployment

| Task                                                    | Acceptance                                                                 | Status |
| ------------------------------------------------------- | -------------------------------------------------------------------------- | ------ |
| `wrangler.json` with the cron trigger and static assets | `wrangler dev` serves the application locally                              |        |
| `scripts/deploy.ts` with provisioning                   | Tests cover the skip, the creation of the database, and the deploy command |        |
| Deploy workflow after CI on `main`                      | A green `main` deploys when the secrets exist                              |        |
| `docs/operations.md`                                    | The owner can set up secrets and Access by following it                    |        |

## M6 Later requirements

Each later requirement of section 6 of the requirements becomes its own milestone when its condition is met, in this order: LR-01 contribution ledger, LR-02 blind ceilings, LR-03 auction clock, LR-04 pre-mortem, LR-10 e-mail digest, LR-06 uploads, LR-07 PDF reading, LR-08 IPTU connector, LR-09 MSB, LR-05 shadow bids.

## Working rules

- One task per commit, with a Conventional Commit subject.
- A task starts with its acceptance test.
- A change to a number in the requirements changes its regression test in the same commit.
- `npm run check` passes before every push.
