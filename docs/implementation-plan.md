# Implementation plan

The plan delivers [product-requirements.md](product-requirements.md) in milestones. Each milestone ends with `pnpm run check` green on `main`, which deploys it. A task is done when its acceptance check is a passing test. The status column is updated in the same commit that finishes the task.

## M0 Foundation

| Task                                                             | Acceptance                                                      | Status |
| ---------------------------------------------------------------- | --------------------------------------------------------------- | ------ |
| Port the atelier guardrails with tests                           | `pnpm run check:source`, `toolkit sorted`, and their tests pass | Done   |
| Add the layer dependency check                                   | `tests/checks/architecture-rules.test.ts` passes                | Done   |
| CI on pull requests and on `main`                                | The CI workflow runs every check                                | Done   |
| Pin the development dependencies with a lockfile                 | `pnpm install --frozen-lockfile` succeeds in CI                 | Done   |
| Record decisions, requirements, architecture, plan, and glossary | The documents exist and pass the language check                 | Done   |

## M1 Domain

| Task                                                             | Acceptance                                                                  | Status |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| `money.ts`: half-up percentages, ratios, largest remainder split | Splits add up to the total for any amount and weights                       | Done   |
| `bisection.ts`                                                   | Finds the boundary of any monotonic condition over integers                 | Done   |
| `evidence.ts` and `cost-line.ts`                                 | Each line kind gives the amount of section 7.1 of the requirements          | Done   |
| `scenario.ts`                                                    | The reference example gives R$ 112,130.89, R$ 22,869.11, 20.40%, and 29.11% | Done   |
| `ceiling.ts`                                                     | The reference example gives R$ 101,425.89, 16.94%, and 68.12%               | Done   |
| `sensitivity.ts`                                                 | Rows at 80%, 90%, 100%, and 110% of the sale price                          | Done   |
| `group.ts`                                                       | The group example of section 7.6 to the cent, including more members        | Done   |
| `decision.ts`                                                    | Everyone, majority of people, and majority of shares, with ties left open   | Done   |
| `funnel.ts`                                                      | Every entry rule of FR-21 and the manual move checks                        | Done   |
| `diligence.ts`                                                   | A checklist per sale type with lawyer flags                                 | Done   |
| `lot.ts`                                                         | Saved search matching and version comparison of FR-01, FR-02, and FR-06     | Done   |
| `bid.ts`                                                         | Allowed status changes and the ceiling alert of FR-22                       | Done   |

## M2 Database

| Task                                                            | Acceptance                                               | Status |
| --------------------------------------------------------------- | -------------------------------------------------------- | ------ |
| Initial migration with every table of the architecture          | Applies on an empty SQLite database in the tests         | Done   |
| D1 shaped `Database` type and the SQLite test harness           | The same repository code runs on D1 and on `node:sqlite` | Done   |
| Repositories for people, groups, opportunities, and versions    | Round trips keep every field, and history is append-only | Done   |
| Repositories for scenarios, cost lines, votes, bids, activities | Queries only return rows of the person's groups          | Done   |

## M3 Application

| Task                                                                      | Acceptance                                                       | Status |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------ |
| `importListPart` and `finishListImport`                                   | FR-02 checks, including the second import that creates nothing   | Done   |
| `createOpportunity` and evidence versions                                 | FR-03 and FR-05 checks                                           | Done   |
| `saveCostLine`, `saveScenarioInputs`, and `showLot`                       | FR-10 to FR-14 checks through the use case                       | Done   |
| `createGroup`, `inviteMember`, `acceptInvitation`, and the deal use cases | FR-16 to FR-18 checks                                            | Done   |
| `castVote`                                                                | FR-19 and FR-20 checks, with the automatic move and its activity | Done   |
| `recordBid`                                                               | FR-22 checks, including undo                                     | Done   |
| `runDailyJob`                                                             | FR-21 and FR-23 checks                                           | Done   |

## M4 Web

| Task                                                            | Acceptance                                                 | Status |
| --------------------------------------------------------------- | ---------------------------------------------------------- | ------ |
| Access token verification                                       | FR-24 checks with signed test tokens                       | Done   |
| Router, same-origin check, and security headers                 | Unknown routes give 404 and cross-origin posts give 403    | Done   |
| Style sheet from the sober direction with both themes           | The CSS guardrails pass and both themes define every token | Done   |
| Opportunities and funnel pages                                  | Rendered markup passes the view checks                     | Done   |
| Lot page with the deal ruler, form fallback, and browser module | FR-15 checks through the router                            | Done   |
| Group, import, bids, and dossier pages                          | FR-16, FR-02, FR-22, and FR-28 checks through the router   | Done   |

## M5 Deployment

| Task                                                     | Acceptance                                                          | Status |
| -------------------------------------------------------- | ------------------------------------------------------------------- | ------ |
| `wrangler.jsonc` with the cron trigger and static assets | `wrangler dev` serves the application locally                       | Done   |
| `pnpm run deploy` with the migrations                    | A test keeps the migrations before the deploy                       | Done   |
| Workers Builds on every push                             | `main` deploys, and other branches get a Preview without a database | Done   |
| `docs/operations.md`                                     | The owner can set up secrets and Access by following it             | Done   |

## M6 Gaps in the first release

These parts of the requirements were still missing after M5. Each one is a task of its own. Later rows came from a second pass over every acceptance criterion, and the last five from a check of accessibility, layout, and printing in a browser.

| Task                                                                                                                                               | Requirement | Status |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------ |
| Edit the decision rule of each subject per group                                                                                                   | FR-19       | Done   |
| Record evidence for each lot field, not only for scenario inputs and cost lines                                                                    | FR-05       | Done   |
| IPTU and other debt lines with years, amounts, status, and the payer hypothesis                                                                    | FR-09       | Done   |
| Checklist answers with a status, a note, and a source, and professional reviews with the assumptions they cover                                    | FR-07       | Done   |
| Purchase structure and exit rule of each deal                                                                                                      | FR-16       | Done   |
| A "My bids" page across every opportunity of the person                                                                                            | FR-22       | Done   |
| Undo the last automatic move from the activity feed, and hold a card a member moved back                                                           | FR-21       | Done   |
| Auction dates and stages, the minimum price per stage, and the other sale terms of FR-04                                                           | FR-04       | Done   |
| Show debts before and after the acquisition date                                                                                                   | FR-09       | Done   |
| A task to add the source link of a manual lot                                                                                                      | FR-03       | Done   |
| Each task shows its reason, the evidence it needs, a suggested person, and the results it affects                                                  | FR-08       | Done   |
| Split the aggregate line and show how much is itemized and how much is left                                                                        | FR-10       | Done   |
| The dossier names its author                                                                                                                       | FR-28       | Done   |
| Tables become lists on small screens                                                                                                               | FR-26       | Done   |
| Simulate another member count, share mode, or contributions without saving                                                                         | FR-18       | Done   |
| Read every lot of a group in a fixed number of queries (D-46)                                                                                      | Section 8   | Done   |
| Write a whole import in one transaction and a fixed number of queries (D-47)                                                                       | Section 8   | Done   |
| A regression test renders the list, the funnel, and My bids of 500 lots under 300 ms                                                               | Section 8   | Done   |
| The import lists the expected columns of a refused file and the reason for each row it could not read                                              | FR-02       | Done   |
| A refused form explains each problem in plain words from the copy module, never with an internal code                                              | D-61        | Done   |
| Filter the lot list by funnel column, property kind, city, and the lots waiting for my vote                                                        | Section 10  | Done   |
| A new sale type drops the checklist items of the previous one and keeps the answers to the shared items                                            | FR-07       | Done   |
| Typed shares that do not add up to 100.00% show the amount missing or over                                                                         | FR-16       | Done   |
| My bids shows the bidder's name and the person's own share of each group bid                                                                       | FR-22       | Done   |
| A bid keeps its auction stage, deposit, and payment method                                                                                         | FR-22       | Done   |
| The sale terms keep every version with its source, author, and time, and the lot page lists them                                                   | FR-06       | Done   |
| Every change to a lot, a deal, or the group settings is logged with its author, and the lot page lists it (D-19)                                   | FR-27       | Done   |
| In the week of an auction, a critical task asks for a fresh check of the sale terms                                                                | Section 8   | Done   |
| Every stage has a time, the next open stage shows the days left on the lot, the list, and the funnel, and a lot without stages has a critical task | Section 8   | Done   |
| Each lot value shows its author and date next to its class and source, without opening it                                                          | FR-05       | Done   |
| An open decision lists who voted for, who voted against, and who has not voted, on the list and the lot page                                       | FR-19       | Done   |
| Each import logs its file, its states, and its counts, including the unchanged lots and the rows not read                                          | Section 9   | Done   |
| The members page shows the pilot metrics: weekly triage, triage within two days, time to decide, confirmed inputs, and bids above the ceiling      | Section 11  | Done   |
| A regression test keeps every text color at a contrast of 4.5 to 1 in both themes                                                                  | FR-25       | Done   |
| An unexpected failure answers with a page that says what happened and what to do, and logs the error                                               | Section 8   | Done   |
| The lot list shows fifty lots per page, and the page links keep the filters                                                                        | Section 8   | Done   |
| Every form field on a rendered page has a label, and every id is the target of a label or an aria reference                                        | Section 8   | Done   |
| The triage buttons tell assistive technology which choice is the person's vote                                                                     | Section 8   | Done   |
| The focus ring keeps a contrast of 3 to 1 on both grounds of both themes                                                                           | Section 8   | Done   |
| No page is wider than the screen at 360, 768, 1024, 1280, and 1600 pixels                                                                          | FR-26       | Done   |
| A printed dossier keeps each section whole on its page                                                                                             | FR-28       | Done   |
| The interface reads in Brazilian Portuguese, with Brazilian money, date, and number formats                                                        | D-61        | Done   |
| A state list goes up in parts of 100 lines, so an import fits the CPU limit of the Workers Free plan                                               | FR-02, D-49 | Done   |

## M7 Later requirements

Each later requirement of section 6 of the requirements becomes its own milestone when its condition is met, in this order: LR-01 contribution ledger, LR-02 blind ceilings, LR-03 auction clock, LR-04 pre-mortem, LR-10 e-mail digest, LR-06 uploads, LR-07 PDF reading, LR-08 IPTU connector, LR-09 MSB, LR-05 shadow bids.

## M8 Solid screens

The steps and their rules are in [solid-migration.md](solid-migration.md) (D-64). In December 2026 the screens moved again, from Solid to React with Base UI and Motion (D-77).

| Task                                          | Acceptance                                                                      | Status |
| --------------------------------------------- | ------------------------------------------------------------------------------- | ------ |
| Tooling, the `/app/` route, and the app shell | `pnpm run check` passes with Solid 2.0, Vite, and a rendered shell test         | Done   |
| Groups                                        | Router tests read JSON, and component tests cover the list and a new group      | Done   |
| Lots of a group                               | Filters, pages, mini rulers, votes, and the feed match today's page             | Done   |
| Lot, first part                               | The reference example of the requirements renders to the cent                   | Done   |
| Lot, second part                              | Checklist, debts, reviews, sale terms, documents, and evidence work as today    | Done   |
| Lot, third part                               | Deal, shares, bids, votes, funnel moves, and history work as today              | Done   |
| Funnel and My bids                            | Both screens match today's pages                                                | Done   |
| Members                                       | Members, rules, the saved search, and the pilot metrics work as today           | Done   |
| Import                                        | A list goes up in parts and ends with the same result as today                  | Done   |
| New lot                                       | A lot added by hand opens its page                                              | Done   |
| Dossier                                       | The printed dossier keeps each section whole on its page                        | Done   |
| Cutover                                       | The app answers at `/`, the HTML routes are gone, and the docs describe the app | Done   |

## M9 Verdict

The owner asked for Knockdown to say on its own when a lot is worth buying, and for clicks that answer at once (D-09, D-28, D-29, D-65).

| Task                                                                                   | Requirement | Status |
| -------------------------------------------------------------------------------------- | ----------- | ------ |
| `verdict.ts`: the verdict at the minimum price and the largest bid for the target      | FR-30       | Done   |
| Group assumptions fill every missing input of a lot as a hypothesis                    | FR-29       | Done   |
| The members page edits the assumptions, and the API refuses a negative one             | FR-29       | Done   |
| The lot page shows the verdict, and the list shows it on every row, worthwhile first   | FR-30       | Done   |
| The daily job discards a triage card whose verdict is a loss, and the feed can undo it | FR-30, D-09 | Done   |
| Buttons and links answer a press at once, and a vote shows the choice before the reply | Section 8   | Done   |

## M10 Automation

The owner asked for Knockdown to do everything on its own except the bid (D-05, D-09, D-28, D-29, D-66).

| Task                                                                                          | Requirement        | Status                              |
| --------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------- |
| A worthwhile triage card moves to analysis, and a card the verdict discarded comes back       | FR-30, D-09        | Done                                |
| Every automatic move of a run is written in one batch                                         | D-46               | Done                                |
| The funnel settles the triage columns after an import and after the assumptions change        | FR-30              | Done                                |
| The verdict judges every upcoming auction stage and heads with the cheapest                   | FR-30              | Done                                |
| A sale price per square meter for each city and a renovation per square meter                 | FR-29              | Done                                |
| The lot list opens with the daily summary, and the daily job e-mails it when a binding exists | FR-31, D-66        | Done                                |
| The daily job checks whether the CAIXA list downloads with a plain request                    | FR-32, D-05        | Done                                |
| Import the CAIXA list on its own, in parts that fit the Free plan                             | FR-32              | Waits for the list check to succeed |
| A sale price per square meter for each neighborhood, with the city as the fallback            | FR-29              | Done                                |
| The verdict panel compares the appraisal per square meter of a lot with its neighborhood      | FR-33, D-28        | Done                                |
| The lot page lists the steps after winning, the resale documents, and lots at the same time   | FR-35              | Done                                |
| A test screen shows the lots as cards in a marketplace style, with sidebar filters and chips  | FR-30              | Being tried                         |
| A lot that pays only at a later stage says which stage and the gap at the next one            | FR-30, D-72        | Done                                |
| The lot page shows the cases and the yearly return, and a pessimistic loss is a risk          | FR-11, FR-30, D-73 | Done                                |
| The cost template covers the legal advisor, the documents, and the eviction                   | FR-29, D-74        | Done                                |
| Debts show their chance, the record a risk level, and the extrajudicial notices are checked   | FR-09, FR-34, D-75 | Done                                |
| Comparable listings give a median price per square meter and suggest the sale price           | FR-36, D-76        | Done                                |

## M11 System review

Reviews of the whole system, one each for the data and the decisions, the security, and the interface, found about 75 problems. They are grouped here by what they changed. The open rows wait for the owner or for a later task.

| Task                                                                                                                                          | Requirement  | Status              |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------- |
| Read the activity feed through newest-first indexes, with no table scan                                                                       | D-105        | Done                |
| Save and remove one cost line at a time, so two people editing a sheet keep both lines                                                        | FR-29        | Done                |
| Weigh the votes by the typed deal shares, and keep the approved ceiling when the rule changes                                                 | FR-19        | Done                |
| Keep the Worker variables of the dashboard when the deploy writes its configuration                                                           | D-48         | Done                |
| Run the daily job one group at a time, without a second digest on a rerun, and with a timeout on the CAIXA check                              | FR-31, FR-32 | Done                |
| Read each record once per request and settle a batch move in one pass, with a query budget test per action                                    | D-105        | Done                |
| Deploy only from `main`, through the `production` environment, with a timeout and read-only access                                            | Review       | Done                |
| Print a restore point before the migrations and restore the database with `pnpm run database:restore`                                         | Review       | Done                |
| Refuse a new migration that renames or drops a column or a table                                                                              | Review       | Done                |
| Fetch the Access keys with a timeout, cache them, and answer 503 when they cannot be read                                                     | Review       | Done                |
| Check that the person belongs to the group or the lot of every endpoint before the handler runs                                               | Review       | Done                |
| Let only an admin change another member's deal share, remove another member, or change the share mode                                         | FR-19        | Done                |
| Read a listing link only on a public address, following each redirect by hand and stopping at a size                                          | FR-36        | Done                |
| Bound the size of every request body and of the import summary, refuse other origins on the live socket, and answer a malformed path with 404 | Review       | Done                |
| Take every number in the texts from its constant or limit, with a check, and fix the plurals                                                  | Review       | Done                |
| Fix the texts that promised an automatic import, an account deletion, or showed invented data                                                 | Review       | Done                |
| Remove the unreachable new lot page, the unused contract exports, and the old configuration files                                             | Review       | Done                |
| Keep the lot tab in the address, so a link to a window of the Check tab opens it                                                              | Review       | Done                |
| Give each window its own parameter in the address, drop invalid values, and animate the wait for a photo                                      | D-96         | Done                |
| Fix the React warnings and fail a client test that writes to the console                                                                      | Review       | Done                |
| Run the CI checks and the test shards in parallel, with the coverage checked on the merged report                                             | Review       | Done                |
| Move the Cloudflare secrets into the `production` environment and limit it to `main`                                                          | Review       | Waits for the owner |
| Let only an admin change the decision rules, as the owner chose                                                                               | FR-19        | Done                |
| Delete an account from the product, keeping the name in the history with a deleted mark                                                       | Review       | Done                |
| Replace the bottom bar on small screens with a menu button                                                                                    | D-62         | Waits for the owner |
| Keep or remove the marketplace test screen of M10                                                                                             | FR-30        | Waits for the owner |
| Check that a migration already applied in production never changes                                                                            | Review       | Done                |
| Back up the database to R2 every week and alert the owner by issue when the daily run or the backup fails                                     | Review       | Done                |
| Restore each weekly backup into a temporary database and compare the row counts with production                                               | Review       | Done                |
| Parse each file once in `pnpm run check:source`                                                                                               | Review       | Not started         |

## Working rules

- One task per commit, with a Conventional Commit subject.
- A task starts with its acceptance test.
- A change to a number in the requirements changes its regression test in the same commit.
- `pnpm run check` passes before every push.
