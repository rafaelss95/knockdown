# Coding standards

These rules apply to every change in this repository.

## Language

Write code, docs, tests, commits, and logs in American English. The interface text is in Brazilian Portuguese (D-61).

Use `color`, not `colour`. Use `center`, not `centre`. Use `gray`, not `grey`. Use `-ize`, not `-ise`. Use `behavior`, not `behaviour`. Use `canceled`, not `cancelled`. Use `catalog`, not `catalogue`. Use `favorite`, not `favourite`. Use `license`, not `licence`.

Do not abbreviate names. Write `configuration`, not `config`. The allowed abbreviations are `alt`, `css`, `faq`, `href`, `html`, `id`, `json`, `og`, `src`, and `url`.

A plain `status` means only whether a record is active or archived, as in `LotStatus`. Every other state takes the name of its entity and aspect, as in `BidProgressStatus`, `DebtPaymentStatus`, and `InvitationResponseStatus`. Its fields, parameters, and columns follow the aspect too, as in `progressStatus` and `progress_status`.

Do not use an em dash in prose. Do not use a semicolon in prose. Use a period or a comma and start a new sentence when you need a break.

Brazilian terms get an English name in code. The mapping lives in `docs/glossary.md`, which is the only document that may spell the original Portuguese terms. The CAIXA listing format is an external contract, so its column names live in `source/adapters/caixa/caixa-format.ts`. Test fixtures that copy that format live in `tests/fixtures`.

Interface text lives in `source/client/copy.ts`, grouped by subject, as in `copy.lot.description` or `copy.bid.edit`, and a test fails when a text sits at the top level. `copy.ts` keeps only what the first screen needs: the subjects of the `copy` object that a shell part shows and the few functions the shell calls.

The subjects only screens show live in `screenCopy`, in `source/client/texts/screen-copy.ts`, read the same way, as in `screenCopy.debt.title`, and a subject lives in only one of them.

The functions that only screens loaded on demand call live in `source/client/texts`: the enum labels in `lot-labels.ts` and `group-labels.ts`, the problems in `problem-texts.ts`, the sentences in `sentences.ts` and in the file of their subject, such as `group-texts.ts` or `record-texts.ts`, and the long content of the terms and the vocabulary in `content.ts`. A text a shell part needs stays in `copy.ts`, so the first script carries no screen texts.

The text of the daily e-mail lives in `source/adapters/email/digest-email.ts`. The default names of a new cost sheet live in `source/application/cost-template.ts`. The tests in `tests/client` check rendered screens, and they take every text they look for from the copy, through `copy`, `screenCopy`, `problemTexts`, and the label and sentence functions.

A check reads the words of the copy and flags any literal in those tests that holds one of them or an accented letter, so a test title names an action in English and never a button label. Data a test types, saves, or serves, such as a street or a reason, goes in a named constant, which the check lets through, and the test asserts on that constant. A client test fails when it writes an error or a warning to the console, so a React or Base UI warning breaks the build.

The only exception is the jsdom warning about the `search` element, which jsdom does not know. The design-system Select, MultipleSelect, and CheckboxField hold their own value from the default they mount with and pass it to Base UI as a controlled value, so a save that changes the default of an open form does not warn, and a slider whose range has no width gets one step. The language check allows Portuguese only in these places.

A number in the copy comes from the constant or limit it describes, as in `textLimits[TextKind.NAME].maximumLength` or `IMPORT_FILE_RETENTION_DAY_COUNT`, and `countedText` in `source/client/texts/counted-text.ts` picks the singular or the plural for it. A check flags any digit written in a copy literal, except an ordinal such as 1ª, a legal reference after art., CPC, CTN, Lei, or §, an example after Ex.:, and a code such as A4.

## Architecture

The application follows Clean Architecture. Each layer is a folder under `source`.

| Layer            | May import                                                | Holds                                                         |
| ---------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| `domain`         | `domain`                                                  | Money, costs, scenarios, bid ceilings, groups, votes, funnel  |
| `application`    | `domain` and `application`                                | Use cases and the ports they need                             |
| `adapters`       | `adapters`, `application`, `contract`, and `domain`       | D1 repositories, Access identity, HTTP routes, views, and API |
| `infrastructure` | `adapters`, `application`, `domain`, and `infrastructure` | The Worker entry, the composition root, and platform bindings |
| `client`         | `client`, `contract`, `domain`, and the React packages    | Browser code and the React app                                |
| `contract`       | `application`, `contract`, and `domain`                   | The JSON shapes that the API and the app share                |
| `checks`         | `checks`, Node built-ins, and TypeScript                  | The guardrails, the asset build, and the deploy steps         |

Only the checks layer imports Node built-ins. The checks layer may import any package, and the client may import `react`, `react-dom/client`, `react-router`, `motion/react`, and the Base UI components it uses. The Worker has no runtime dependency.

Money is an integer number of cents. Rates are integer basis points. Percent shares use the largest remainder method so the parts always add up to the whole.

A use case receives its ports as arguments. It never reads a global, the clock, or a random source directly. The clock and the identifier source are ports too.

## Imports

Import a project file through a `#` subpath declared in `package.json`.

Do not use a relative import.

## Comments

Do not write comments in code or style sheets.

## Types

Use `type`, not `interface`.

Use an `enum` for a fixed set of values. Do not use a union of literals.

Sort enum members and the fields of a `type` alias.

Read a property with a dot, as in `activity.detail.part`. Brackets are only for a name a dot cannot write, such as `headers['content-type']`, a computed key, or an index.

The TypeScript package is 5.9. The checks walk `createSourceFile` from that compiler.

## Style sheets

Each style sheet holds one responsibility. `source/client/main.css` only imports the global sheets: `styles/breakpoints.css` (the only place that defines `@custom-media`), `styles/tokens.css` (custom properties and themes), `styles/base.css` (element defaults), `styles/motion.css` (keyframes), and `styles/print.css` (print rules not tied to a component).

Each design-system component imports its own sheet, beside its `.tsx`, such as `button.tsx` importing `#source/client/design-system/button.css`, so a sheet loads with the code that renders it.

A component's rules live in its sheet, its `@media (--small-screen)`, `@media (prefers-reduced-motion: reduce)`, and `@media print` blocks included, and a sheet that uses a breakpoint imports `styles/breakpoints.css`, which adds no CSS of its own. A check fails when the index imports anything but existing global sheets, each once, or when a sheet is never imported.

No file passes 1000 lines. The generated `package-lock.json` is the only exception.

Style parts with classes. Element selectors live only in `styles/base.css`, for the defaults of each element, and every part a component renders gets its own class, such as `.sheet-cell` instead of `.sheet td`. Do not style an id selector or an inline style.

A declaration value never holds a colon, as in `transition: transform: …`, since the browser drops the whole declaration. Classes, custom properties, custom media, and keyframes are named in kebab case. Strings in style sheets use double quotes.

A rule never overrides another. The same selector appears once in a sheet, a property appears once in a rule, and a less specific selector never comes after a more specific one that it would beat in the devtools.

Every transition and animation in a sheet has a `@media (prefers-reduced-motion: reduce)` block in that same sheet that sets it to `none` for the same selector.

Stylelint lints every style sheet through `npm run check:styles`, with the configuration in `source/checks/stylelint/style-config.ts`. It turns on the built-in rules for validity, duplicates, descending specificity, units, colors, the type scale, element and id selectors, raw width media, and names, and it ignores comments that try to turn a rule off.

The project rules live beside the configuration, under the `knockdown/` namespace. `npm run format` applies every fix Stylelint can make, such as the property order and the blank lines.

| Rule                               | What it enforces                                                                             |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| `knockdown/blank-lines`            | At most one blank line in a row, and every block on its own line                             |
| `knockdown/border-value`           | Borders made of rem lengths, a line style, and a color variable                              |
| `knockdown/breakpoint-definitions` | `styles/breakpoints.css` defines the small, medium, and large screen media                   |
| `knockdown/comment-free`           | No comments                                                                                  |
| `knockdown/press-feedback`         | Every style with a pointer cursor has an `:active` press                                     |
| `knockdown/property-order`         | Custom properties first, then properties in alphabetical order that keeps the computed style |
| `knockdown/reduced-motion`         | Every transition and animation stops under reduced motion in the same sheet                  |
| `knockdown/selector-anchor`        | Every compound selector rests on a class, an attribute, or a state                           |
| `knockdown/single-font-family`     | One font per sheet                                                                           |
| `knockdown/string-quotes`          | Double quotes                                                                                |

Use CSS variables for colors and the font.

Use `rem` for lengths, including borders. Do not use `px` or `em`.

Use one font family throughout the application. Choose animation behavior by interaction and respect reduced-motion preferences.

Define `@keyframes` for every animation name.

Use `cursor: not-allowed` on `button:disabled` and `[aria-disabled="true"]`.

Space siblings with `gap` on their flex or grid parent. Reach for a margin only when no parent can hold the gap. Do not break lines with `<br />`: put each line in its own block and let the parent's gap space them.

## API contract

Every route is declared once in `source/contract/endpoints.ts`, with its method, path, body, and answer. The Worker builds its route tables from that file with `route(endpoints.name, handler)`, and the client calls `callApi(endpoints.name, { body, parameters })`. A test checks that the Worker serves exactly the endpoints of the table. Rules that both sides check, such as the floor range or the length of a name, live in the contract or the domain and are imported by both.

Every field has a limit, and the limit comes from the kind of the field, never from its domain (D-104). Each request body is a Valibot schema in `source/contract/*-requests.ts`, built with the field builders of `source/contract/request-fields.ts` from the kinds in `source/domain/field-limits.ts`: `textField(TextKind.DESCRIPTION)` for any description, `optionalNumberField(NumberKind.AMOUNT)` for any amount, `listField(item)` for any list.

A new field picks the kind that fits it and never a number of its own. A test fails when a request field lacks a limit or a code a schema can answer lacks a text in the app.

Every write to D1 passes an `AuditStamp`, so each row records who created it, who changed it last, and when (D-99). A person's deletion sets `is_deleted` instead of removing the row, and every read of those tables skips deleted rows.

## Interface

The owner set these rules for the screens. They hold on every screen, along with the canvas.

- Every control that shows only an icon has a tooltip from Base UI. Do not use the `title` attribute.
- A form inside a panel opens in a dialog, and a choice uses the custom `Select`. No native control is left unstyled.
- The filters of the lots open in a side sheet, as in the canvas.
- A lot card shows the photo of the lot.
- Above 45rem the vocabulary is a book icon beside the initials. On a small screen, up to 45rem wide, it is an item of the person's menu.
- The menu of the person follows the canvas and offers to restart the onboarding.
- The triage is a funnel of card columns side by side.
- A small screen shows no table, only cards. On wider screens, every list of records can be seen as cards or as a table.
- Layouts are named after the width of the screen (small, medium, large), never after a device. The check rejects phone, mobile, tablet, desktop, and laptop in code.
- The hammer of the brand strikes once when the page opens, in 150 ms, as the canvas frame of the brand shows. The mark and the name sit `1rem` apart.
- A small screen keeps the brand and the initials at the top of every screen. The page scrolls below the header, never behind it.
- On a small screen the header of a lot leaves with the page, and a bar of one line keeps its name and the button that records a bid.
- A screen a link opens starts at its top, and going back brings back the place the last screen had, also while its data still loads.
- A dialog scrolls alone while it is open. Its form saves with "Salvar". Cancelar comes first and the main action last, at the right, and both have the same width. The filters sheet opens from the left with the same pair fixed at its foot.
- A long list, such as the lots, the notifications, or the cards of a funnel lane, loads more as it scrolls. It has no pager, no "Mostrar mais", and no button to try again. While the next page loads, a spinner and a line of text say so, and a page that fails is asked for again by itself after a short wait. The cards of a lane are already in the browser, so more of them show without a spinner, and the count of the lane is always the full number.
- The search of the lots sits in the filter row, not beside the page actions.
- A menu does not repeat the label of the control that opens it. A divider comes before "Ver todos", and its arrow sits at the right.
- A value shown once for the whole list, such as the target of the group, is not repeated on each row.
- An address opens the map from its icon and its text. There is no separate "Ver no mapa".
- A whole lot card is a link. A broken photo says it is not available.
- An empty state sits in the middle of the screen and enters with a short animation.
- Data the API does not send is shown only as an example, marked as such.
- An action label names the thing without an article, as in the labels that register a lot, a bid or a debt.
- A form that records something found elsewhere starts with its link. The state field comes before the city.
- A minimum count is a select of thresholds, such as two or more. A multiple select shows a checkbox at the left of each option.
- Choosing the other kind opens a field to say what it is.
- Visible text never cites internal decisions or requirements, such as D-35 or FR-30.
- A button that opens a dialog carries the dialog title as its label. An icon-only edit or remove button on a row is the exception: its tooltip is only the verb, such as Editar or Remover, and the dialog title names the thing.
- A blank table cell shows a hyphen.
- Cancelar on a form that has typed data asks before it discards the data.
- Dialogs keep the title and the actions fixed, and only the body scrolls.
- A confirmation asks a question that starts with "Tem certeza que deseja", then says what happens, and offers Cancelar and Confirmar.
- Every save shows a spinner in its button until the answer comes back.
- Every behavior asked for gets a test that shows it.
- Test data that does not matter to the test, such as an address, a name, a company, or a free note, comes from the seeded generators in `tests/support/fake.ts`, built on Faker with the Brazilian locale. The seed is fixed, so a run repeats itself. Data the test depends on, such as an order, an accent, or a format, stays written in the test.
- Everything in `source/client/features` composes the components in `source/client/design-system` and nothing else. A feature renders no native tag, passes no `className` or `style`, and imports neither Base UI nor Motion. When a feature needs a look the design system lacks, add an agnostic component or a prop to the design system rather than a class to the feature.
- The design system builds on its own primitives. Text goes through Paragraph, Text, Heading, Subheading, Status, and Time, links through TextLink and the button components, and layout through Stack, Grid, List, and DefinitionList. Only the primitive files may render text tags such as p, h1 to h6, strong, a, or label. Every other part of the design system is a composite: it renders no native element at all and composes the primitives, which take their look from props.

  The primitives are listed in `source/checks/design-system-rules.ts`. `npm run check:source` reports a native element in any composite. When a composite needs markup no primitive offers, a primitive grows a look or a new primitive file holds that markup, as `header-grid.tsx`, `stepper.tsx`, and `wizard-frame.tsx` do.

- A component made of parts is a namespace, as in Base UI: `List.Root` with `List.Item`, `DefinitionList.Root` with `DefinitionList.Item`, `DialogForm.Root` with `DialogForm.Actions` and `DialogForm.Cancel`, `Menu.Root` with `Menu.Action`, `Menu.Divider`, `Menu.Link`, `Menu.Note`, and the menu placed at a given element, `Timeline.Root` with `Timeline.Item`, `HeaderGrid.Root` with `HeaderGrid.Slot`, and `Wizard.Root` with its bar, columns, card, aside, footnote, source, and why.

  The module exports the namespace, and its parts stay private to it. A component without parts stays a plain function.

- The design system knows nothing of the app. Its files import only React, Base UI, Motion, other design-system files, and the copy, forms, and keys modules.
- A feature imports only its own folder and `features/common`.
- Every class in the client style sheets belongs to design-system markup or to `index.html`. A class nothing uses is removed.
- A table is a DataView. A column describes itself with width, isNumeric, and emphasis, never with a class.
- Screens and panels use the field and button components. Native input, select, textarea, and button elements live only in the field primitives listed in `source/checks/design-system-rules.ts` and in the button and tabs components, and `npm run check:source` reports any other use.
- A save button is never disabled to wait for a valid form. People press it, and the form shows the problems next to the fields or in its problem list. While a save runs, the button takes `isBusy`, which shows the spinner and blocks a second press. `npm run check:source` reports a submit button with `isDisabled` and any `isSubmitDisabled` prop.
- A form dialog says Cancelar and Salvar, unless it does not save anything, as when it generates a PDF, filters, or sends an invitation. Its title is a statement, never a question. A confirmation works the same way: the title names the operation, and the text below asks whether the person is sure and then says what follows.

  When it opens, the first field takes the focus, except on touch screens. A dialog or sheet without a field takes the focus itself, so no button looks pressed when it opens. The person's menu and a confirmation start on their first control when the keyboard opens them. A confirmation that acts on lots lists them, as the move of lots does.

  While it saves, a second submit is ignored, the fields do not take edits and fade after a short wait, and Cancelar, Esc, and a click outside do not close it. DialogForm holds that lock for every dialog form, so a form only returns the promise of its submit and uses DialogCancel.

- A screen loads behind one skeleton, `RouteSkeleton`. The router keeps a default shape for each route in `routeShapes`, and a check fails when a route has none. Once a screen shows its data, and again when it leaves, it records its shape in the browser: the header parts, and for a list the rows, the columns, and the table or cards. The next visit replays that shape from the first frame, per route and per screen size, and a list screen always takes the view its person chose.
- A dialog that edits a saved record shows when that record last changed, through the `note` of FormDialog, in the left corner of the footer beside the buttons. The same words serve a record that was only created and one that was edited since.
- Each kind of value has its own field component, one per file at the root of `source/client/design-system`, such as `MoneyField`, `NumberField`, or `PostalCodeField`. A field does not take a kind prop.
- A form error shows in the danger color with an alert icon. A warning about the analysis keeps the highlight color.
- A problem the API answers shows next to what the person pressed only inside a form, where it explains a field or the whole form. Outside a form, such as a button of the selection bar, a vote, or a card moved on the board, the problem is a danger toast. `ProblemList` decides this by itself: inside a `Form` it lists the problems, and anywhere else it raises one toast per answer.

  Each action clears its problems before it tries again, so the same problem shows again on the next failure. Each toast tone has its own background and icon, success green, neutral gray, and danger red, and no toast is white. A toast is success when something changed, neutral when the action changed nothing, and danger when it failed.

- A batch action that cannot run yet is blocked, not hidden: it keeps its place, does nothing when pressed, and its tooltip says why, such as choosing a lot first.
- An amount typed from the comma starts at zero.
- A lot card or row is one link that covers it. The title is plain text.
- A component takes `children` for the content it lays out and does not read: the body of a panel, a dialog, or a stack. Content the component places in a fixed spot, formats, or repeats is a named prop, such as `badge`, `description`, `hint`, `label`, or `title`.

  Data the component reads to decide what to draw is a typed prop too, such as `items` of a list or `columns` of a table. A component with more than one slot for content takes one named prop per slot and keeps `children` for the main one, if it has one.

## Sorting

Sort JSON keys, enum members, `type` fields, the attributes of each JSX element (a spread starts a new run), the class names of a `className`, `.gitignore` entries, and the marked lists in `README.md`.

`package-lock.json` is generated and is not sorted by hand.

`npm run check:sorted` enforces that order. Oxfmt sorts imports.

## Checks

`npm run check` runs oxlint, oxfmt, Stylelint, the TypeScript compiler, the bundle budgets, the sort check, the line ending check, the source rules, the dead code check, the duplicate code check, the domain diagram check, and the tests.

CI runs them in parallel jobs: one job runs every static check as its own step, other jobs check the screens in a browser, and others share the test files by size with `npm run test:shard`, where a screen test counts for more because it takes longer, and a last job merges their reports with `npm run test:merge` and checks the coverage minimum on the whole suite, since one shard alone falls below it.

A pull request also gets the commit subject check. The `all-checks` job fails when any other job fails or is canceled, and it is the one the `main` branch requires before a merge. Every job reuses `node_modules` while the lockfile and the Node version stay the same. The duplicate code check is jscpd with no clone allowed in the scripts, the source, or the tests, counting blocks of 50 tokens and 5 lines and leaving import lists out.

A repeated block becomes a shared function, component, constant, or test helper. The dead code check is knip, and it also reports an export of an entry file that nothing imports, such as a contract type no client or worker reads. Only the exports of `source/infrastructure/worker.ts` are left out, since Cloudflare loads them from the Worker module.

`npm run check:screens` builds the client, opens every screen in a real browser with the sample data of `tests/screens`, and runs the page checks of the [toolkit](https://github.com/rafaelss95/toolkit) on it: text that is cut or pushes the page sideways, neighbors with different heights, contrast, focus, dialogs, the place after going back, and movement.

Name a screen or a check to run only that, as in `npm run check:screens -- funnel text-fit`. It takes minutes, so it stays out of `npm run check`, and CI splits the screens among several jobs. `toolkit.config.json` lists the screens and says why each check that does not fit the app is left out. A new screen needs a line there, and a test fails when the router has a screen the list lacks.

`docs/domain-model.md` is a Mermaid entity relationship diagram that `npm run diagram` writes from the migrations: every table, its columns without the audit ones, and every foreign key with its cardinality. A column that stores JSON names its domain type through the map in `source/checks/domain-diagram.ts`.

`npm run format` writes it too, the pre-commit hook in `.githooks` writes and stages it when a commit changes a migration, and `npm run check:diagram` fails when the file differs from what the migrations give. `npm install` points Git at `.githooks`.

Run `npm run check` before handing off a change. For a reported regression, add a test that reproduces it first. Review the final diff. If a check cannot run, report the blocker and do not claim it passed.

GitHub Actions skips a draft pull request. A workflow that listens to `pull_request` uses `opened`, `ready_for_review`, `reopened`, and `synchronize`. Each job checks `github.event.pull_request.draft == false`, so the run starts when the pull request leaves draft. A push to `main` still runs. Concurrency cancels the older run for that pull request.

`.oxlintrc.json` extends the lint of the [toolkit](https://github.com/rafaelss95/toolkit), and `docs/lint-exceptions.md` says why this repository turns a rule off. A new rule, or a change to one, goes to the toolkit. `npm run lint` runs with `--type-aware`, so the rules that need types check every file.

The toolkit keeps [one way to write each thing](https://github.com/rafaelss95/toolkit/blob/main/docs/testing.md#one-way-to-write-each-thing). These choices shape most of the code:

- A named function declares its return type. A callback passed straight to a call does not.
- A promise nobody waits for ends in `.catch(reportError)`. A promise the code waits for sits in `try` and `catch`. There is no `finally`, `then`, or `void`.
- A list a function receives is a `ReadonlyArray`. A function never assigns to what it receives. A component keeps what changes in state or in a `Store`.
- A function has at most 50 lines and a file at most 400. A long screen is split into the parts it shows, and a long test into the behaviors it checks.
- A number other than 0, 1, -1, an array index, or an enum value is a named constant.
- A test has no `describe` and no condition. A value that must be there is read through `required`.

A value of type `any` is narrowed before use. An array from `Array.isArray` is read as `ReadonlyArray<unknown>`, a string becomes an enum member through `memberNamed` or `enumValue` before any comparison, and JSON from the API goes through its answer schema.

Use `test`, not `it`, for a test case. A component has its own test file, in a folder that mirrors the source, such as `tests/client/design-system/money-field.test.tsx` for `source/client/design-system/money-field.tsx`.

Vitest fails when coverage of `source` is under 90%. Every calculation in `docs/product-requirements.md` has a regression test that reproduces its numbers to the cent.

Keep nesting at most 3 levels. That covers JavaScript blocks, nested callbacks, CSS selectors, and folders below a root such as `source`.

Name variables, functions, methods, properties, and classes in the positive. Invert the condition instead of using a negative name.

CSS keeps one blank line between sibling rules and at-rules. The first rule in a block has none before it, consecutive statements such as `@import` sit on consecutive lines, and every block starts on its own line. Two blank lines in a row are not allowed. Oxfmt ignores `*.css`.

Object keys are alphabetical. Oxlint `sort-keys` fails when they are not. Custom properties in a style rule are alphabetical by name. A later duplicate keeps its place because it wins the cascade. Other properties in the same rule are alphabetical only while that order leaves the computed style the same. A shorthand stays before the longhand that follows it, and a repeated property keeps its place.

A chain of `===` tests on one value is a `switch` with a `case` for every value and no `default`. Any `if` or ternary that compares a value with an enum member is a `switch` too, usually in a small named function such as `isPending(status)`, so a new member of the enum forces a decision everywhere.

A `case` has no braces unless it declares a binding, and Oxlint `unicorn/switch-case-braces` enforces it. Sequential `if` tests that exclude each other on the same value use `else if`, after any leading guard that returns, throws, continues, or breaks.

A numeric constant is named for what it measures. A duration or a size includes the unit, such as `IN_BASIS_POINTS`, `IN_CENTS`, `IN_MILLISECONDS`, or `IN_SECONDS`. Two concepts that share a value still get two constants. A name such as `numberThree`, `three`, or `value3` fails the check.

A function, method, arrow, callback, and test body has no blank line inside it. A blank line between top-level functions stays. `npm run format` strips those inner lines after Oxfmt, and `format:check` fails if they come back.

A function returns `null` for an absent value. It does not return or assign `undefined`. Object types are named `type` aliases, not inline `{ ... }` and not `interface`. Consecutive `const` declarations have no blank line between them.

An internal `href` starts with `/`. External links stay absolute.

An element has an `id` only when a `aria-controls`, `aria-describedby`, `aria-errormessage`, `aria-labelledby`, or `for` attribute points at it, or when it is the skip link target `content`. Every other hook is `data-part`. Scripts find it with `querySelector`.

`Tone`, in `design-system/tone.ts`, is the meaning of a color, and every component that takes a color takes this one enum:

- `Tone.ACCENT` draws the eye to the next step or to the brand, with no judgment.
- `Tone.DANGER` marks a failure, a loss, or an action that destroys, such as a delete button.
- `Tone.NEUTRAL` gives information with no judgment, such as a count or an action that changed nothing.
- `Tone.SUCCESS` says an action finished or a result is good, such as a saved change or a worthwhile verdict.
- `Tone.WARNING` asks for attention when nothing failed, such as a lot below the target or missing data.

`Emphasis` sets how strong a text or an icon without a meaning is: `DEFAULT` for the main text, `SOFT` for secondary text, and `FAINT` for metadata. Text and icons take either one, typed as `TextColor`. A `*Look` enum names a visual variant of one component that carries no meaning, such as `ButtonLook.SECONDARY`, `DividerLook.MENU`, or `PillLook.QUIET`, and its values are names, never class names.

Represent interactive state with data attributes, such as `data-open` or `data-tone`, not an `is-` or `has-` class. Base and variant classes may be combined when that improves component styling.

## Automated conventions

These checks complement the prose rules above. They run in `npm run check:source`, `npm run check:styles`, `npm run lint`, or more than one of them.

| Convention                                                                                                                  | Tool                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Allowed abbreviations in identifiers and markup                                                                             | `source/checks/abbreviation-rules.ts` and `id-denylist` in the lint of the toolkit    |
| Boolean names start with `can`, `has`, `is`, or `should`                                                                    | `source/checks/boolean-prefix-rules.ts`                                               |
| Semantic `--color-*` tokens and control borders through `var(--color-control-border)`                                       | `source/checks/color-token-rules.ts`                                                  |
| Breakpoints use `--large-screen`, `--medium-screen`, and `--small-screen`                                                   | Stylelint `knockdown/breakpoint-definitions` and `media-feature-name-disallowed-list` |
| Each layer imports only the layers it may depend on                                                                         | `source/checks/architecture-rules.ts`                                                 |
| The client takes enums, types, and literal constants from the domain, never its functions (D-95)                            | `source/checks/client-domain-rules.ts`                                                |
| The copy writes no number, only the constant or limit it describes                                                          | `source/checks/copy-number-rules.ts`                                                  |
| A property with a literal name is read with a dot, never with brackets                                                      | Oxlint `typescript/dot-notation`                                                      |
| A plain `status` holds only an active or archived enum, and every other `*Status` enum names its entity and aspect          | `source/checks/status-naming-rules.ts`                                                |
| SQL writes stamp the audit columns, deletions only mark rows, and reads skip deleted rows (D-99)                            | `source/checks/sql-audit-rules.ts`                                                    |
| A new migration never renames or drops a column or a table, and a recorded migration never changes                          | `source/checks/migration-rules.ts`                                                    |
| `main.css` imports only the global sheets, each component imports its own, and breakpoints live in `styles/breakpoints.css` | `source/checks/client-styles.ts` and Stylelint `at-rule-disallowed-list`              |
| No file passes 1000 lines, except the copy and the lock file                                                                | `source/checks/file-size-rules.ts`                                                    |
| Decision and requirement references such as D-95 or FR-12 appear only in the docs, never in code, text, or messages         | `source/checks/reference-rules.ts`                                                    |
| Element selectors only in `styles/base.css`, and no colon inside a declaration value                                        | Stylelint `selector-max-type` and its CSS parser                                      |

## Guardrails

| Rule                                                                                                                                                                                                   | Check                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Custom properties in each style rule are alphabetical                                                                                                                                                  | Stylelint `knockdown/property-order`                                                                                                 |
| Properties are alphabetical only where the order does not change the computed style                                                                                                                    | Stylelint `knockdown/property-order`                                                                                                 |
| Equality on one value is a switch without default, and exclusive tests use else if                                                                                                                     | `source/checks/control-flow-rules.ts`                                                                                                |
| A numeric constant names its concept and, for a duration or size, its unit                                                                                                                             | `source/checks/quantity-rules.ts`                                                                                                    |
| A function body has no blank line inside it, and the formatter does not put one back                                                                                                                   | `source/checks/blank-line-rules.ts`                                                                                                  |
| A number other than 0, 1, -1, an array index, an enum value, or a named const initializer is a named constant                                                                                          | `no-magic-numbers` in the lint of the toolkit                                                                                        |
| CSS keeps one blank line between sibling rules and at-rules, and Oxfmt does not format those files                                                                                                     | Stylelint `at-rule-empty-line-before`, `knockdown/blank-lines`, and `rule-empty-line-before`, and `source/checks/formatter-rules.ts` |
| Absent values are `null`, object types are named, and consecutive `const` declarations stay together                                                                                                   | `source/checks/value-rules.ts`                                                                                                       |
| Internal hrefs are root-relative                                                                                                                                                                       | `source/checks/href-rules.ts`                                                                                                        |
| Every form field has a label, sits inside one, or names itself with an aria attribute                                                                                                                  | `source/checks/label-rules.ts`                                                                                                       |
| An id is the target of a label or aria reference, and scripts use querySelector                                                                                                                        | `source/checks/identifier-rules.ts`                                                                                                  |
| A state is a data attribute instead of an is- or has- class                                                                                                                                            | `source/checks/class-rules.ts`                                                                                                       |
| Domain, application, adapters, infrastructure, client, and checks respect the dependency rule                                                                                                          | `source/checks/architecture-rules.ts`                                                                                                |
| An API path lives only in `source/contract/endpoints.ts`, the client calls `fetch` only in its transport, and Worker routes come from the endpoints                                                    | `source/checks/endpoint-rules.ts`                                                                                                    |
| Native inputs, selects, textareas, and buttons live only in the field and control components                                                                                                           | `source/checks/native-control-rules.ts`                                                                                              |
| Tables live only in DataView, and a link that looks like a button is a ButtonLink                                                                                                                      | `source/checks/markup-rules.ts`                                                                                                      |
| Features compose only design-system parts and their own folder or `features/common`, the design system knows nothing of the app, keeps text tags in its primitives, and every stylesheet class is used | `source/checks/design-system-rules.ts`                                                                                               |
| Rendered screens have no inline styles, state classes, relative links, or ids that are repeated or that nothing references, and every form field has a label                                           | `tests/client/clean-markup.ts`                                                                                                       |

## Dependencies and commits

Pin every direct dependency to an exact version in `package.json`. Commit `package-lock.json`.

Commit messages are free. Pull request titles follow Conventional Commits, with the types listed in the README, and CI checks the title of every pull request.
