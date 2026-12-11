# Solid migration plan

This plan is a record. In December 2026 the screens moved from Solid to React with Base UI and Motion (D-77).

The owner chose to build the screens with Solid 2.0 instead of HTML assembled in the Worker (D-64). This plan is the handoff for that work. It lists the target, the order of the steps, and the rules that keep the repository's guardrails green on every step. Update it in the same commit that finishes a step.

## Target

The screens become a Solid 2.0 single-page app served as static files. The Worker keeps the domain, the use cases, the D1 repositories, the Access check, the import of list parts, and the daily job, and it answers JSON under `/api`.

```text
source/
  domain/          unchanged
  application/     unchanged
  contract/        the JSON shapes and enums that the API and the app share
  adapters/
    access/        unchanged
    caixa/         unchanged, the Worker still reads list parts
    database/      unchanged
    http/          the JSON routes under /api, without views or copy
  infrastructure/  Worker entry and composition root
  client/          the Solid app: routes, screens, components, copy, formats, API calls
  checks/          unchanged guardrails, extended to .tsx files
```

The dependency rule changes in two places. The client may import `client`, `contract`, `domain`, and the Solid packages. The adapters may import `contract`. Nothing else changes.

## Packages

Pin every package to an exact version, as the coding standards require, and commit the lockfile. Check the latest compatible versions when you install them.

| Package                     | Kind        | Notes                                                               |
| --------------------------- | ----------- | ------------------------------------------------------------------- |
| `solid-js`                  | runtime     | 2.0.5 or later on the 2.0 line                                      |
| `@solidjs/web`              | runtime     | Same version as `solid-js`. It owns `render` and the JSX types      |
| `@solidjs/router`           | runtime     | The 2.x line, which is the one for Solid 2. Links no longer preload |
| `vite`                      | development | The version that `@solidjs/vite-plugin` 3 expects                   |
| `@solidjs/vite-plugin`      | development | 3.x, with the Rust compiler on top of OXC                           |
| `@solidjs/testing-library`  | development | The `next` tag. The `latest` tag is still the Solid 1 line          |
| `@testing-library/jest-dom` | development | Matchers for component tests                                        |
| `jsdom`                     | development | The test environment for components, as in the Solid testing guide  |

`tsconfig.json` sets `"jsx": "preserve"` and `"jsxImportSource": "@solidjs/web"`. Solid 2 removed `createResource`, `batch`, `startTransition`, `on`, `produce`, `createComputed`, and `createMutable`, and moved `solid-js/web` to `@solidjs/web`. Code examples written for Solid 1 do not apply.

## Serving

- `vite build` writes the app to `dist`. The Worker build stays with Wrangler.
- `wrangler.json` serves `dist` with `"not_found_handling": "single-page-application"` and `"run_worker_first": ["/api/*"]`.
- Cloudflare Access protects the whole host, so the static files never reach a person outside the policy. The Worker still verifies the Access token on every API request (D-51).
- A static file request never runs the Worker, so it costs no CPU time and does not count against the Free plan limits.
- An API call that answers 401 reloads the page, which sends the person through Access again. The app reloads at most once every 30 seconds and otherwise shows the sign-in panel, so a session that Access cannot renew does not reload forever.

During the migration the Worker also served the app under `/app/` through the `ASSETS` binding, while the HTML routes kept working. The cutover moved the app to `/` and removed the HTML routes.

## API

Each screen has one `GET` that returns its view model, and each action has one call with a JSON body. The paths mirror the routes of today under `/api`.

| Today                                                 | API                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------ |
| `GET /groups`, `POST /groups`                         | `GET /api/groups`, `POST /api/groups`                                    |
| `GET /groups/:groupId`                                | `GET /api/groups/:groupId?filters` with the lots, the page, and the feed |
| `GET /groups/:groupId/pipeline`                       | `GET /api/groups/:groupId/pipeline`                                      |
| `GET /groups/:groupId/bids`                           | `GET /api/groups/:groupId/bids`                                          |
| `GET /groups/:groupId/settings` and its three posts   | `GET /api/groups/:groupId/settings`, then members, search, and rules     |
| Import page, upload, parts, and finish                | `POST /api/groups/:groupId/import/parts` and `/import/finish` as JSON    |
| `GET /groups/:groupId/opportunities/new` and its post | `POST /api/groups/:groupId/opportunities`                                |
| `GET /opportunities/:opportunityId`                   | `GET /api/opportunities/:opportunityId` with every section of the lot    |
| Simulation, group simulation, and dossier             | `GET /api/opportunities/:opportunityId/...` as JSON                      |
| `GET /opportunities/:opportunityId/costs.csv`         | `GET /api/opportunities/:opportunityId/costs.csv`, unchanged             |
| The 22 lot actions, from the scenario to the bid undo | The same paths under `/api` with JSON bodies                             |
| `POST /theme`                                         | Removed. The app keeps the choice in the browser and sets `data-theme`   |

Amounts travel as integer cents and rates as integer basis points. The app parses what a person types and formats what it shows, so `format.ts` and `copy.ts` move to `source/client`. The language check then allows Portuguese in `source/client/copy.ts` instead of `source/adapters/http/copy.ts`. Every mutation keeps the same-origin check (D-54).

### Calls from the app

- The client may not import `application`, so a type that a call takes from there goes through the contract, as the views already do. `GET /api/groups/:groupId` takes the list filter and the page number, for example.
- `pageHref` in `views/opportunities.ts` builds the query of the lot list, and `list-query.ts` reads it. Move the names of the query and its builder into the contract, so the Worker and the app share them.
- Send every call with `redirect: "manual"`. When a session ends, Access may answer with a redirect to its sign-in page, which the browser hands over as an opaque redirect. Treat it like a 401 and reload the page.
- `vitest.config.ts` leaves only the entry `main.tsx` and the Cloudflare types out of coverage.

## Order

Each step is a vertical slice: the API calls with router tests that read JSON, the screen with component tests, and a browser check of the journey on the local server. Every step ends with `npm run check` green on `main`.

1. Tooling: the packages, `tsconfig.json`, Vite, the `/app/` route, the architecture rule, the language rule, knip entries, and oxlint on `.tsx` files. The app shell has the layout, the navigation, and the theme.
2. Groups: the list of groups and a new group.
3. Lots of a group: filters, pages, the mini ruler, triage votes, and "O que mudou".
4. Lot, first part: the summary, the scenario, the cost sheet, the ruler, and the results.
5. Lot, second part: the checklist, debts, reviews, sale terms, documents, and the evidence of each value.
6. Lot, third part: the deal and shares, bids, decision votes, pipeline moves, and the history.
7. Pipeline and My bids.
8. Members: members, decision rules, the saved search, and the pilot metrics.
9. Import: the parts protocol of D-49 moves into the screen, and the end of an import becomes a JSON call.
10. New lot.
11. Dossier, with the print style sheet.
12. Cutover: the app moves to `/`, the HTML routes, views, and the markup tests go away, and the docs change with them (D-44, D-49, D-61, FR-15, the architecture, and the operations guide).

## Progress

The session that started this plan could not install packages, so it built the API of each step first. The next session installed them and builds the screens one step at a time.

| Step                 | API                                                                                         | Screen |
| -------------------- | ------------------------------------------------------------------------------------------- | ------ |
| Tooling              | The `/api` router, JSON errors, JSON body readers, and the contract layer                   | Done   |
| Groups               | `GET` and `POST /api/groups`                                                                | Done   |
| Lots of a group      | `GET /api/groups/:groupId` with filters, pages, and the feed                                | Done   |
| Pipeline and My bids | `GET /api/groups/:groupId/pipeline` and `/bids`                                             | Done   |
| Members              | `GET /api/groups/:groupId/settings`, then members, search, and rules                        | Done   |
| Lot, three parts     | `GET /api/opportunities/:opportunityId` and the 22 actions, each answering the new lot view | Done   |
| Simulations          | `GET .../simulation?bid=` in cents and `POST .../group-simulation`                          | Done   |
| Import               | `POST /api/groups/:groupId/import/parts` and `/import/finish`, both JSON                    | Done   |
| New lot              | `POST /api/groups/:groupId/opportunities`                                                   | Done   |
| Dossier              | `GET .../dossier` and `GET .../costs.csv`                                                   | Done   |
| Cutover              | The Worker answers only under `/api`, and the app answers at `/`                            | Done   |

### What the tooling step put in place

- `vite.config.ts` builds `source/client/index.html` into `dist/app` with the base `/app/`, and Lightning CSS expands the custom media of `main.css`. `npm run build` runs the old asset build and then `vite build`.
- `wrangler.json` names the `ASSETS` binding. The Worker answers a `GET` under `/app/` that matches no file with the app shell, so a deep link opens the app. Every other path still reaches the HTML routes and the API.
- `source/client/router.tsx` holds the routes with the base `/app`. `source/client/paths.ts` builds every link. A screen that has not moved yet keeps its HTML path there, so the navigation leaves the app for it, and each step switches its paths to the app.
- `source/client/shell.tsx` has the skip link, the logo, the navigation of the current group, and the theme button. The theme is stored in `localStorage` and set as `data-theme` on the document.
- `source/client/copy.ts` holds the text of the app, and the language and visible text checks accept it. It grows with each screen and replaces `source/adapters/http/copy.ts` at the cutover.
- The architecture check lets the client import `solid-js`, `@solidjs/web`, and `@solidjs/router`, and the abbreviation check accepts the name `solid-js`.
- Vitest runs two projects. `worker` runs the tests in Node as before. `client` runs `tests/client` in jsdom with the Solid plugin, which also loads the `jest-dom` matchers. Coverage counts `source/client` except `main.tsx` and the two browser modules.
- `tests/client/clean-markup.ts` runs the href, class, label, and id checks and the inline style check on the rendered markup.

### What the groups step added

- `source/client/api/transport.ts` sends every call with `redirect: "manual"`, reloads the page on a 401 or an opaque redirect, and turns a refused call into an `ApiCallError` with the problem codes of the Worker. `source/client/api/groups.ts` names the calls of the screen.
- The shell wraps every screen in `<Errored>` and `<Loading>`. A `missing` problem shows the missing page, and any other failure shows a panel with a button that tries again.
- `source/client/copy.ts` has every problem text of the pages, plus the problems of the API. `tests/client/copy.test.ts` keeps both lists equal until the cutover.
- `tests/client/local-worker.tsx` answers the `fetch` calls of the app with the Worker itself over SQLite, so a component test walks the real API. The client project inlines every import in jsdom, so `tests/support/sqlite-database.ts` and `tests/repository-root.ts` load the Node built-ins with `process.getBuiltinModule`.
- The abbreviation and color checks now read `.tsx` files too.
- `/app/` sends a person with a group to the lots of the first one, and a person without one to the groups.

### What the lots step added

- `source/contract/list-query.ts` holds the names of the lot list query, its builder, and its reader, and the Worker and the app both use it. A query leaves out the empty filters and the first page.
- `source/contract/list-import.ts` holds the problems of a CAIXA list, so the import screen can name them later.
- `source/contract/shared.ts` passes the app the types and enums it takes from the application layer: the activity kinds, the deal changes, the link kinds, and the settings parts.
- `source/client/copy.ts` is now a full copy of `source/adapters/http/copy.ts` plus the text of the app, and `source/client/format.ts`, `source/client/activity.ts`, `source/client/lot-summary.ts`, and `source/client/ruler-geometry.ts` copy the formats, the activity details, the lot summary, and the ruler geometry of the pages. `tests/client/parity.test.ts` checks that every label, text, format, and geometry gives the same result as the pages, so the two copies cannot drift before the cutover removes the old ones.
- The lot list screen votes in the triage and undoes an automatic move from the feed, then asks for the list again. The links to a lot and to a new lot still open the HTML pages.

### What the first lot step added

- `/app/opportunities/:opportunityId` shows the summary, the deal ruler, the results with the break-even points and the sensitivity table, the cost sheet, and the scenario form. Every action answers the new lot view, and the screen shows it without a second request.
- The hammer of the ruler asks `GET .../simulation?bid=` in cents after a short pause and shows only the answer to the last request. PageUp and PageDown move it by R$ 1.000,00, as on the page.
- `source/client/current-group.ts` lets a screen that is not under `/groups/:groupId` name its group, so the navigation shows the links of that group.
- The lot screen is not complete until the third lot step, so `lotPath` in `source/client/paths.ts` still opens the HTML page. Switch it to the app when the lot screen has every section.

### What the second lot step added

- The lot screen has the values of the lot with their evidence and history, the sale terms with their versions, the checklist of the sale type, the debts grouped by the acquisition year, the professional reviews, and the document links.
- A form checks what the page form checked before the call and shows the same problem codes, through `FormError` in `source/client/forms.ts`. The API checks the rest.
- After a new debt, line, or review is saved, the form clears its typed fields and keeps its choices. Solid sets `selected` as a property, so `form.reset()` would send every select back to its first option.

### What the third lot step added

- The lot screen has the open tasks, the deal with its members, shares, and pocket limits, the purchase structure and exit rule, the vote to enter the auction, the bids, the manual move, the version history, and every activity of the lot.
- A placed bid first asks `GET /api/opportunities/:opportunityId?bid=` for the lot at that value and shows the bid, the profit, the pocket bid limit, and the ceiling. Only the confirmation sends `isConfirmed: true`. "Voltar sem registrar" goes back to the form.
- The lot screen now has every section, so `lotPath` opens it in the app, from the lot list and from the feed. The dossier and the group simulation still open their HTML pages.

### What the pipeline step added

- `/app/groups/:groupId/pipeline` shows every column with its rule and the cards in it, each with its mini ruler, and `/app/groups/:groupId/bids` lists the bids of the group with the bidder, my share, the ceiling, and the profit. The navigation links to both in the app.

### What the members step added

- `/app/groups/:groupId/settings` adds members, changes the decision rules and the saved search, and shows the pilot metrics. Each action answers the new settings view.
- The saved search form mounts again with every saved view, so it shows the states in capitals and the lists without blanks, as the server stored them.
- `source/client/parts/view-action.ts` runs an action for any view, the lot view or the settings view.

### What the import step added

- `source/client/list-import-job.ts` runs the parts protocol of D-49 in the app: it reads the file as UTF-8 or Latin-1, sends parts of 100 lines with the first 20 lines, sends a part again at half its size after a pause that grows with each failure, stops after four failures in a row, and ends with `POST .../import/finish` as JSON.
- `/app/groups/:groupId/import` shows the progress, the result with the rejected rows, a file that is not a CAIXA list with the headings it needs, and an import that stopped in the middle.
- `source/contract/list-import.ts` holds the list problems and the part sizes that the Worker and the app share, and `source/client/copy.ts` copies the CAIXA headings, checked against `caixa-format.ts` by the parity test.

### What the new lot step added

- `/app/groups/:groupId/opportunities/new` creates a lot by hand through `POST /api/groups/:groupId/opportunities` and opens it in the app. A state that is not two letters shows the problem before the call, as the page did.

### What the dossier step added

- `/app/opportunities/:opportunityId/dossier` shows the results, the cost sheet with the evidence of each line, the sale terms, the values of the lot, the tasks, the checklist, the debts, the reviews, and the history. The print style sheet of `main.css` hides the navigation and the forms, so the browser prints it as the page did.
- `/app/opportunities/:opportunityId/group-simulation` simulates another group with `POST .../group-simulation` and changes nothing saved. It starts from the members of the deal and two empty rows.
- The costs CSV is a download from `GET /api/opportunities/:opportunityId/costs.csv`, linked from the lot screen.

### What the cutover did

- The app answers at `/`. `vite.config.ts` builds it into `dist` with the base `/`, `source/client/paths.ts` has no prefix, and `wrangler.json` serves `dist` with the single-page fallback and runs the Worker first only for `/api/*`. The `ASSETS` binding is gone.
- The Worker answers only the API. `application-handler.ts` checks the session and hands every request to the API router. The HTML routes, the views, `copy.ts`, `format.ts`, `forms.ts`, `html.ts`, the two browser modules, and their asset build are gone, with the markup tests of the pages and the parity test.
- `source/client/public/_headers` sends the content security policy and the other security headers of the pages with every static file (D-54).
- The label, format, and problem text tests moved to `tests/client` and read `source/client/copy.ts`. The problem text test also reads the codes of the app forms and the problems of the API.
- The language check allows Portuguese only in `source/client/copy.ts` and in `tests/client`, and the visible text check only in `source/client/copy.ts`.
- A 401 reloads the page at most once every 30 seconds, and the failure panel asks the person to sign in when the session ended.
- The import summary is read only from JSON, so `finishedListFrom` and the form summary are gone.

An API error answers `{ "problems": [...] }` with the same problem codes as the forms, plus `signed-out` (401), `cross-origin` (403), `missing` (404), `request-body` (400), and `failed` (500). An action on the members page answers the new settings view, and an action on a lot answers the new lot view, so a screen needs no second request. A placed bid needs `isConfirmed: true`, or the API answers `bid-confirmation`, so the screen shows the bid at that value before the person confirms it.

## Tests

- The domain and application tests stay as they are.
- The router tests read JSON instead of HTML.
- Component tests render each screen with `@solidjs/testing-library` in jsdom and run the label, id, class, and href checks on the rendered markup, which today run on the pages the Worker renders.
- Coverage covers `source/client` once the component tests exist, with the same thresholds.
- A browser check with Playwright walks the main journeys before the cutover: import a list, triage, fill a lot, vote, bid, and print the dossier.

## Plan limits

The Worker stops rendering HTML, so a request spends its CPU time on the use cases and on JSON. The analysis of every lot still runs in the Worker, so a group that follows a few hundred lots can still pass the 10 milliseconds of the Free plan (D-40). The ruler can later run the scenario in the browser, because the domain is plain TypeScript that the app may import.
