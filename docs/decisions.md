# Decisions

This file records every product and technical decision behind Knockdown. Each entry says what was decided and why. An entry marked "Confirm" is a default chosen so the work can continue. The owner can change it without touching the rest. The open questions of the earlier Portuguese PRD (questions 1 to 22) are answered here and referenced as Q1 to Q22.

## Product scope

### D-01 The first release is a private tool for one invited group

The first release covers opportunities entered by hand or imported from the CAIXA state list, an evidence class on every number, the cost sheet, scenarios with the bid ceiling and break-even points, the deal ruler, the group purchase with shares, maximum contributions and the pocket ceiling, group triage votes, the board with automatic moves, My bids, and the activity feed.

Why: these are the parts the group uses every week, and none of them depends on a source that blocks automation.

### D-02 Work that waits for a later release

Page capture from CAIXA, the MSB aggregator, the IPTU connector, PDF extraction, document uploads, the e-mail digest, the auction clock, the pre-mortem, shadow bids, and the dossier PDF move to later milestones. Each one has a milestone in [implementation-plan.md](implementation-plan.md).

Why: each depends on an external source, a paid platform feature, or a legal review that is not in place yet.

### D-03 No city is built in

A saved search filters by state and city. There is no default city. A lot without a reliable city shows "location pending" and is never placed in a city by guessing. (Q1)

Why: the group may look anywhere, and a silent default would hide lots.

### D-04 CAIXA first, MSB later

The first source is CAIXA. MSB stays out until its terms of use are reviewed, and when it arrives it is always marked as a secondary source. (Q2)

Why: CAIXA is the primary source for its own lots, and MSB only repeats data from other sources.

### D-05 CAIXA lots arrive as the state list file

A member downloads the state list file from the CAIXA site and uploads it. Knockdown reads the file, matches lots by the CAIXA property number, records every price or discount change as a new version, applies the saved searches, and opens a triage card for each new match.

Once a day, the daily job requests the list of each state in the saved search with one plain request, reads only its first bytes, and logs whether the list header came back. It never requests other CAIXA pages, never retries a refusal another way, and imports nothing on its own yet.

Why: the CAIXA site has refused automated requests, and the product must not get around access controls. Everything after the download is automatic. The owner asked for the download to be automatic too, and a test from outside the Worker got an error, so the daily check shows from the Worker itself whether a plain download works before an automatic import is built.

### D-06 Any other lot can be entered by hand

A member can create an opportunity from any auctioneer by typing the fields and the source link. The source is recorded as typed by a member.

Why: auctions happen on many sites, and the group should not wait for a connector.

### D-07 A daily job keeps the board current

A scheduled job runs every day at 06:00 Brazil time (09:00 UTC). It re-checks deadlines, evidence age, and board rules, sends the daily summary (D-66), checks the CAIXA list (D-05), and records what it did in the activity feed. Imports happen when a member uploads a list. The suggested rhythm is one upload per week. (Q4)

Why: auction dates move slowly, and one pass a day reads each group in a fixed number of queries (D-46).

### D-08 A member's move back holds the card

A card that a member moved back, discarded, or returned with an undo stays in that column. The daily job and every recalculation leave it there until a member moves it forward or resumes the automatic moves on the lot page.

Why: an automatic rule must never overturn a decision a member just made and explained.

### D-09 The verdict moves cards in triage both ways

While the triage of a card is open, the board discards it when its verdict is a loss (D-29) and moves it to "In analysis" when its verdict is worthwhile, and logs the reason in the feed. A triage vote that passed or failed wins over the verdict. A card the verdict discarded comes back to triage once a new price or new assumptions stop it from losing money, unless the votes rejected it.

The undo in the feed brings a card back and holds it (D-08). A card that a member moved forward is never moved by the verdict. The browser asks the Worker to settle the triage columns right after an import and after the assumptions change, and the daily job settles every column.

Why: the owner asked for Knockdown to do everything on its own except the bid. A lot that loses money even at its lowest minimum price needs no vote to leave triage, a lot that reaches the target needs no vote to be analyzed, and the undo keeps every move reversible.

## Data and evidence

### D-10 Every number has an evidence class

The classes are confirmed, reported, hypothesis, and missing. A missing value is never treated as zero. A calculation that needs it shows "not calculated" and names the missing input.

Why: the group must see which numbers are facts before deciding.

### D-11 Any member can confirm a value

A member confirms a value by citing its source, a link or a document reference. The record keeps the author and the time. (Q5)

Why: the group is small and every member does diligence.

### D-12 Professional reviews are recorded by members

A lawyer, accountant, or engineer review is recorded by a member with the professional's name, registration number, date, and scope. Professionals do not need an account. (Q6)

Why: the professionals work outside the tool, and the group needs to know which assumption they approved.

### D-13 History is append-only

A correction adds a new version. Earlier values stay readable with their source and author.

Why: the group must be able to explain any past decision with the data it had at the time.

### D-14 No personal documents are stored in the first release

The first release stores links and typed values, not files. It never stores an owner's tax identification number. Deleting an opportunity deletes everything recorded under it. (Q10)

Why: storing files needs a retention policy and object storage, and links are enough for the documents the group already keeps.

### D-15 IPTU debt is a guided manual task

The IPTU debt has typed fields for the year, principal, fine, interest, reference date, status, and source. There is no automated query. An Aracaju connector waits for the group's lawyer to define a lawful basis for using the owner's tax identification number, which the city portal asks for. (Q3, Q15)

Why: the query needs personal data of a third party, and that needs a legal basis first.

### D-16 A review covers the assumptions of its own profession

A review lists the assumptions it covers. A lawyer covers the checklist items that need a lawyer and the purchase structure. An accountant covers the income tax rate. An engineer covers the renovation cost and the building.

Each assumption that needs a review and has none opens a "Get a professional review" task for that profession. The task does not block "Ready to bid", because the group decides when to pay a professional. The dossier lists the reviews still needed. The owner confirmed that no missing review blocks a bid.

Why: the risk table asks for a review per assumption and a task until then.

### D-17 Debts the buyer pays become one cost line

Each debt line records who pays it as a hypothesis: the buyer, the seller, or the sale price. The lines the buyer pays add up to one cost line in the regularization group, paid before the sale and marked as a hypothesis. Removing a debt line removes its amount from that line. Once a bid is recorded as won, its year is the acquisition year, and the debts are listed apart by their own year: before, in, or after that year, or without a year.

Why: a debt the buyer inherits is a cost like any other, and the group must see it in the ceiling without typing it twice.

### D-18 A list change never overwrites a confirmed value

Each import compares the new list with the previous list, not with the values members recorded. A field the list did not change keeps the member's version. A field the list changed takes the new reported value, unless a member confirmed that field. A confirmed field keeps its value, its history shows both values with their sources, and a critical task asks the group to settle the difference (FR-06).

Why: the source changing a value is news the group must see, while a value a member confirmed with a source changes only by a person's decision.

### D-19 Every change names its author, and nothing removed is lost

Each change a member makes to a lot, a deal, or the group settings adds an entry to the activity log with the author, the time, and the values it recorded or removed. The sale terms also keep every version. The lot page lists every entry of the lot, and the notifications keep to the automatic work, the votes, the bids, the lot changes, and the group settings.

Why: FR-27 asks that every change names who made it and when, and D-13 asks that a removed cost line or debt stays readable with its source and author.

## Calculations

### D-20 Money is an integer number of cents

Every amount is stored and computed as an integer number of cents. Rates are integer basis points, so 5% is 500. A percentage of an amount rounds half up to the cent. Splits between people use the largest remainder method, so the parts always add up to the total.

Why: floating point money drifts, and the group compares results to the cent.

### D-21 A scenario is a sale price, a timeline, and cost lines

A scenario has the estimated sale price, the months until the sale, and cost lines. A cost line is fixed, a percentage of the bid, a percentage of the sale price, a monthly amount multiplied by the months, or an aggregate still to itemize. Income tax is a rate on the gain. Profit is the sale price minus the bid and every cost. The return on total cost and the return on the bid are shown only when their denominator is positive.

Why: these line kinds cover the group's current spreadsheet and every cost in the PRD.

### D-22 The bid ceiling comes from bisection

The bid ceiling is the largest bid, in cents, whose profit is at least the target profit. With a target of zero it is the break-even bid. The search is a bisection over integer cents.

Why: bisection works for any cost line, including the tax on the gain, while a closed formula breaks as soon as a cost is not proportional to the bid.

### D-23 Three break-even points are always shown

The decision view shows how far the sale price can fall, how far the costs other than the bid can rise, and how high the bid can go before the profit reaches zero. Each limit is found by bisection over cents, and a percentage is rounded half up to two decimals. For the reference example these are 16.94%, 68.12%, and R$ 101,425.89.

Why: limits help a group decide better than a single forecast.

### D-24 Income tax is a hypothesis until an accountant approves it

The first release supports individual buyers only. The income tax line uses a rate the group types, labeled as a hypothesis until a professional review is recorded. There is no default rate. The group may type its own rate in its assumptions (D-28), and that rate stays a hypothesis. (Q7)

Why: the right treatment depends on the buyer and the structure, and a default would look like advice.

### D-25 The sale price is typed with its evidence

The estimated sale price is typed with its evidence class and source. Until a member types it, the group's share of the appraisal value estimates it as a hypothesis (D-28). The sensitivity table shows the result at 80%, 90%, 100%, and 110% of that price. (Q8)

Why: there is no reliable public source of comparable sales for these cities.

### D-26 One property, no financing

A scenario models one property bought with the group's money. Financing and the cost of capital are out of the first release. (Q9)

Why: the group buys with its own money today.

### D-27 The group's aggregate cost stays as one line until it is itemized

The R$ 33,574.11 of the group's spreadsheet is one cost line marked "to itemize" until the group provides the breakdown. The reference example with that line is the first regression test. A line marked as part of the aggregate lowers the amount left to itemize by its own amount, so the total stays the same until the itemized lines pass the aggregate. The cost sheet shows the aggregate, the itemized part, and what is left. (Q13)

Why: the breakdown is unknown, and inventing one would fake precision.

### D-28 Group assumptions fill what nobody typed

The group records its assumptions once on the members page: a target return on total cost, a share of the appraisal value as the estimated sale price, the months to the sale, and a value for each line of the cost template. Knockdown applies them when it reads a lot, to every input whose evidence is missing, as a hypothesis with the source "group assumptions".

It does not store them on the lot, so a new assumption reaches every lot at once. A value a member recorded wins. A template line is matched by its label, kind, and group, so a renamed line keeps only what members type. There are no built-in values.

Why: a new lot used to show "not calculated" until someone filled every input by hand, so nothing was automatic after the import. Values the group types keep the numbers theirs, while values built into the product would look like advice (D-24).

The group may also type a sale price per square meter for each city and a renovation cost per square meter. For a lot with a known area, the estimated sale price is the lower of the city estimate and the share of the appraisal value, and the renovation is the cost per square meter times the area. A lot without an area keeps the fixed renovation. The lower estimate keeps the verdict on the safe side when the sources disagree.

A price may name a neighborhood, and the price of the neighborhood wins over the price of the city, so a cheap neighborhood does not borrow the average of the whole city. The group fills these prices from the FipeZAP report, a broker, or a listing it checked by hand, because no free source covers every neighborhood of Aracaju in a form Knockdown can read, and copying listings from the portals would break their terms of use.

Knockdown also works out, without any input, the median CAIXA appraisal per square meter of the lots of the same kind in each neighborhood and compares each lot with it. The appraisal is not a market price, but it is the only neighborhood figure that arrives on its own, and a lot appraised well above its neighbors warns that the sale estimate taken from its appraisal may be high.

### D-29 The verdict checks the group's own rule

Each lot gets a verdict at the cheapest minimum price among the auction stages still to come, or at its price when no stage is recorded: worthwhile when the return on total cost reaches the group's target, below the target when there is profit under it, a loss when the profit is negative, and incomplete when an input or the target is missing.

The verdict shows the largest bid that still reaches the target. Its text names the group's assumptions and says it is a calculation on hypotheses, not a recommendation. The lot list puts worthwhile lots first.

Why: the owner asked for Knockdown to say when a lot is worth buying. Judging at the cheapest minimum price still to come makes a loss mean that no bid works, a second auction included, and the target comes from the group, so the verdict applies the group's rule instead of giving advice.

## Group purchase

### D-30 Members are invited, never public

A group has no public page and no open invitation. Members are added by e-mail by someone already in the group.

Why: offering shares of a deal to the public can be a collective investment offer regulated by CVM.

### D-31 Ways to set shares, stored as exact weights

Shares are equal, proportional to each maximum contribution, or typed percentages. Each member has an integer weight: one per member for equal shares, the maximum contribution in cents for proportional shares, and basis points for typed percentages, which must add up to 10,000. A member's share is the weight divided by the sum of the weights. Limits compare weights and amounts as integers, so a third is exactly a third.

Why: these are the arrangements the group discussed, and basis points cannot hold a third exactly. With 3,333 basis points the pocket bid limit of the reference example would be R$ 9.00 too high.

### D-32 The group ceiling is the lower of two limits

The pocket ceiling is the largest deal the maximum contributions can fund. The pocket bid limit is the largest bid whose cash needs, split by share, fit every maximum contribution. The group bid ceiling is the lower of the return ceiling and the pocket bid limit, and the screen says which one binds.

Why: a deal can be profitable and still not fit the group's pockets.

### D-33 Every member sees every value of the group

Members see each other's maximum contribution, share, votes, and bids, including deposits. (Q14, Q18)

Why: the group is small and trusted, and the pocket ceiling already shows who limits it.

### D-34 Default decision rules

Triage needs a majority of people. Entering an auction and setting or changing the ceiling need everyone. Spending over the renovation budget and accepting a purchase offer need a majority of shares. A group can change any rule. A tie leaves the decision open and names who has not voted. (Q20) The owner confirmed these defaults.

Why: money commitments need everyone, while operational choices follow the money.

### D-35 One member is the bidder and Knockdown never holds money

One member registers with the auctioneer and places the bid. Knockdown records who paid what, and the money stays in the account the group chooses. (Q21)

Why: holding or moving money would make the product a financial service.

### D-36 The purchase structure is recorded and waits for the lawyer

The group records its choice between all members on the property record, a company, or one holder with a contract. The choice stays pending until a lawyer review is recorded, and Knockdown opens a task to check what the auction notice requires from group buyers. (Q19)

Why: each structure changes registration, sale, and tax.

### D-37 Leaving before the sale is a written group rule

Selling a share before the property is sold is out of the first release. The group records its rule as text, agreed with the lawyer. (Q22)

Why: the price of an exiting share is a negotiation, not a formula.

### D-38 A status group triages lots, and each lot has its own deal

A group is the status set of partners who share a saved search, the import inbox, and triage. Each opportunity has its own deal members, who join that deal and set their maximum contribution, share, and role. Not every partner has to join every deal.

Why: the partners look at many lots together but fund each purchase with a different mix of people.

### D-39 Tasks are derived, not stored

Open tasks come from the data on every read: missing links, missing inputs, concerns, contradicted values, missing reviews, and deal problems. Nothing has to remember to close them. Each task names its reason, the evidence it needs, and the results it affects. It suggests the bidder for deal tasks and reviews, and the member who added the lot for the rest.

Why: a stored task can go stale, a derived one cannot.

## Platform

### D-40 One Cloudflare Worker

One Worker serves pages, JSON endpoints, static files, and the daily job. There is no server framework. It starts on the Workers Free plan, which allows 10 milliseconds of CPU time per request. The browser sends a state list in parts, so an import fits that limit (D-49). The group moves to Workers Paid when its pages pass the limit, which a group that follows a few hundred lots can do.

Why: one deployable unit is the simplest thing to build, deploy, and watch, and the owner chose to start without paying for the platform.

### D-41 D1 with SQL migrations

The data lives in Cloudflare D1. The schema changes only through numbered SQL migrations in `migrations`. Repositories write plain SQL with bound parameters.

Why: D1 is SQLite, which the tests can run locally, and plain SQL keeps the adapters small.

### D-42 No Queues and no R2 in the first release

Background work runs inside the daily job and the request that triggers it. Files are links.

Why: both are paid or need billing details, and the first release does not need them.

### D-43 Few runtime dependencies

The Worker ships this repository's code and the few modules that `source/checks/architecture-rules.ts` allows in its layers. Development dependencies are pinned to exact versions with a committed lockfile.

Why: fewer dependencies mean fewer updates and a smaller attack surface.

### D-44 Static screens and a JSON API

The screens are a React app built into static files (D-77). Cloudflare serves the files without running the Worker, and the Worker answers only under `/api`, with one view per screen and one call per action. The draggable hammer, the dragged board cards, the live figures, and the import of a state list in parts run in the app. Until December 2026 the Worker rendered HTML pages with small browser modules and form fallbacks.

Why: a static file costs no Worker CPU time, and each screen needs one API call, so a screen stays fast on a phone.

### D-45 Workers Builds deploys main

Cloudflare Workers Builds builds every push. On `main` it applies the migrations and deploys the Worker. On any other branch it creates a Preview without a database, so a pull request never touches production data. GitHub Actions runs the checks, the backup, and the daily run check. Until December 2026 a workflow of GitHub Actions deployed `main` after CI.

Why: the deploy follows the same path as the other projects of the owner, each pull request gets an address to open, and GitHub no longer needs the values of the deploy. In exchange, a deploy no longer waits for CI on `main`, so the checks have to pass on the pull request.

### D-46 A request reads a whole group in a fixed number of queries

The lot list, My bids, and the daily job read each table once for the whole group and then analyze every lot in memory. Only the lot page reads a single lot. The automatic moves of a run, and their feed entries, are written in one batch, which D1 counts as one query. The number of queries of a request never grows with the number of lots.

Why: D1 allows 50 queries per request on the Free plan and 1,000 on the paid plan. One query per table and lot passed the paid limit at a few dozen lots, far from the 500 lots of the performance requirement.

### D-47 Each import request writes everything or nothing

An import request reads what it needs once, works out every new lot, version, list flag, and activity in memory, and writes them in one D1 batch. Each statement carries many rows as one JSON value, split so that no value passes 1 MB. A batch is a transaction, so a failed request writes nothing. A list sent in parts (D-49) keeps the parts that were already saved.

Why: the requirements say that a failed import never fills data in, and a state list can hold thousands of lots, more than the queries D1 allows in one request when each lot needs statements of its own.

### D-48 The database lives in Eastern North America and the Worker runs next to it

The `knockdown` D1 database is created with the location hint `enam`. D1 does not run in South America, and Eastern North America is the closest region to Brazil. `wrangler.jsonc` places the Worker near `aws:us-east-1`, so the queries of a page stay inside one region and only the page itself crosses to Brazil. Static files are still served from the location closest to the visitor.

Why: a page makes up to 30 queries, most of them one after another. From a Worker in Brazil, each query would cross to North America and back, which adds seconds to every page.

### D-49 The browser sends a state list in parts

On the import screen, the app reads the file, splits it into lines, and sends parts of 100 lines. Each part carries the first 20 lines of the file, so the Worker finds the header with the same reader it uses for a whole file.

The Worker imports the rows of the part and answers with its counts, the identifiers and states it read, and the rows it could not read. After the last part, the app posts a summary as JSON. The Worker then marks the lots missing from the list, logs the import, and answers with the result.

A part reads only the lots it carries. A part that fails is sent again at half its size, after a pause that grows with each failure, and the import stops after a few failures in a row with a message that says what was saved. Sending the same file again finishes the import without repeating lots. The summary comes from the app, and it only feeds the counts of the result and of the activity feed.

Why: the Free plan allows 10 milliseconds of CPU time per request. Measured on Node, reading 3,000 rows takes about 17 milliseconds, and a part of 100 rows takes less than one.

## Security

### D-50 Cloudflare Access signs people in

People sign in with Google only, through Cloudflare Access. The owner turned the one-time code by e-mail off. Only the e-mail addresses in the access list of Knockdown get past the sign-in (D-110). Knockdown stores no password. (Q16)

Why: Access gives Google sign-in, revocable sessions, and second factors through the identity provider without auth code in the Worker. It replaces the password sign-in of the earlier PRD. The owner found the Cloudflare code screen confusing, and the partners already have Google accounts.

### D-51 The Worker verifies the Access token on every request

The Worker checks the signature, audience, issuer, and expiry of the Access token on every request and refuses the request when any check fails.

Why: the Worker must not trust a request just because it arrived.

### D-52 A person record is created on the first visit

The first signed-in visit of a person in the access list creates a person record from the Access e-mail. Group membership is separate and is granted per group.

Why: the access list already decides who may enter (D-110), so a group only decides who sees its lots.

### D-53 Development sign-in works only on localhost

When `AUTHENTICATION_MODE` is `development` and the request comes to `localhost`, the Worker uses the e-mail from the `DEVELOPMENT_EMAIL` variable. The deploy script always sets the mode to `access`.

Why: local work needs a person, and production must never accept one without Access.

### D-54 Changes need a same-origin request

A request that changes data must carry an `Origin` header equal to the application's origin. The app and the API send a strict content security policy with no inline script, the app through `source/client/public/_headers`.

Why: this blocks cross-site form posts that would ride the Access cookie.

## Interface

### D-60 The sober direction everywhere

Every screen follows direction 3, sober, with the deal ruler as the only expressive element. (Q17)

Why: the owner rejected direction 2, the auction floor look, as childish.

### D-61 Interface text in Brazilian Portuguese, kept in one module

Every visible text lives in `source/client/copy.ts` and `source/client/texts`, in Brazilian Portuguese. The default names of a new cost sheet live in `source/application/cost-template.ts`. Money, dates, and percentages use the Brazilian formats, such as R$ 78.556,78, 9 de dez. de 2026, and 16,94%.

A form accepts an amount typed with a decimal comma or a decimal point, with or without the thousands dots. There is no translation layer and no choice of country: money is always in reais, and the copy modules are the only place to change a text. Code, docs, tests, commits, and logs stay in English.

Why: the partners read Portuguese, and the owner asked for the code and the docs in English. One module keeps the two apart.

### D-62 Small screens first

Every screen works from 360 pixels wide, with a menu button that opens the navigation on small screens and a top bar on wider screens. Touch targets are at least 2.75rem. Until December 2026 small screens had a tab bar, which ran out of room once the groups menu joined it.

Why: the group checks lots on their phones.

### D-63 The theme follows the device

The first visit follows the device theme. A manual choice is stored in the browser.

Why: the choice should survive a visit without an account setting.

### D-64 The screens become a Solid 2.0 app, and the Worker answers JSON

The owner chose to build the screens with components instead of HTML assembled in the Worker, and chose Solid 2.0 over React and Svelte. The screens become a single-page app served as static files, and the Worker answers JSON under `/api`. The domain, the use cases, and the database stay as they are. [solid-migration.md](solid-migration.md) has the plan and its progress. The cutover in December 2026 moved the app to `/` and removed the HTML pages.

Why: components with typed props are easier to grow than template strings. Solid writes components in TSX, which is plain TypeScript, so oxlint, the compiler, and the checks of this repository keep working, while Svelte files would sit outside them. Solid 2.0 has been stable since November 2026, and static files cost no Worker CPU time on the Free plan. D-77 replaced Solid with React in December 2026.

### D-65 Every press answers at once

Buttons lighten on hover, shrink slightly while pressed, and fade while a request runs. Navigation links do the same. A triage vote shows the chosen option and a busy state before the server answers, and returns to the previous choice if the server refuses it. Every transition lasts at most 0.15 seconds, and reduced motion removes them.

Why: the owner found the clicks unresponsive, because nothing on the screen changed until the server answered.

### D-66 A daily summary on the list and by e-mail

The lot list opens with the lots worth buying, the count below the target, and the auction stages of the next seven days. The daily job builds the same summary. When the Worker has a `send_email` binding named `DIGEST_EMAIL` and a `DIGEST_SENDER` address, it e-mails the summary to every member on a day with a worthwhile lot or an auction coming.

The e-mail text lives in `source/adapters/email/digest-email.ts`, the only interface text outside the copy modules, because the Worker cannot import the client.

Why: the owner wanted to hear about good lots without opening the app. Cloudflare sends to addresses verified in Email Routing at no cost on the Free plan, but it needs a domain on Cloudflare, so the e-mail stays off until the owner sets it up.

### D-67 Empty assumptions use marked system defaults

An assumption the group left empty uses a system default, and the lot shows the source "system default".

The defaults are:

- A target return of 20% on total cost
- 90% of the appraisal value as the sale price, 12 months after the purchase
- An auctioneer commission of 5%, and none in a CAIXA direct sale
- A property transfer tax of 3%
- R$ 3,000.00 for deed and registration
- R$ 200.00 of renovation per square meter, and none on a plot of land
- R$ 300.00 of condominium fee a month for an apartment, and none for other kinds
- R$ 80.00 of municipal property tax a month
- A brokerage of 6% on the sale
- Income tax of 15% on the gain

The verdict moves no card until the group saves its own target.

Why: with every assumption empty, 293 lots showed "incomplete" and the owner saw no verdict at all. The commission follows the CAIXA rule that the buyer pays 5% to the auctioneer in an auction or open bidding and nothing in an online or direct sale, and the minimum of 5% in Decree 21,981 of 1932.

The transfer tax is the 3% rate of Aracaju and Nossa Senhora do Socorro, and the income tax is the 15% rate on a capital gain up to R$ 5 million. The other defaults are starting hypotheses with no source, so they stay marked and never move a card on their own.

### D-68 The reading of the record blocks the verdict, never the analysis

A member records what the property record and the notice say on the lot, and each finding becomes an alert with a weight. A blocking alert turns a profitable verdict into "risk to weigh", so the lot is never called worthwhile and the board never moves it on its own, but the figures stay visible. The browser can read the pasted text of the record and mark what it finds, as a suggestion, and the file never leaves the device.

Why: the study of the course showed that the worst mistake would be a lot called worthwhile while the record hides a debt or a right of someone else. The rules come from the course and stay marked as points for a lawyer. Reading the pasted text in the browser needs no storage and no new package.

### D-69 Carrying costs do not lower the taxable gain

The income tax line taxes the gain plus the carrying costs, so the condominium fee and the IPTU paid until the sale do not lower the tax. Every other cost group still lowers it. The scenario names the usual exemptions, the only property sold for up to R$ 440,000 with no other sale in five years, sales of up to R$ 35,000 in a month, and a reinvestment in another home within 180 days, and asks for an accountant.

Why: the course teaches that the Receita accepts the acquisition costs, the renovation with receipts, and the brokerage, but not the costs of holding the property. Deducting them made the tax too low and the verdict too kind.

### D-72 A lot that pays only at a later stage says so

The verdict still uses the cheapest stage to come, but when the next stage is not worthwhile and a later one is, the lot says which stage pays, when, and how far the minimum bid of the next stage sits above the largest bid for the target. The list puts these lots after the lots that pay at the next stage, and the daily summary marks them.

Why: the analysis guides of the group's legal advisor warn that no bid can go below the minimum of the stage at hand. A lot shown as worthwhile at the first stage's date, when only the second stage pays, invites a bid that loses the target.

### D-73 Scenario cases and a pessimistic floor

The lot page shows an optimistic case (sale 5% higher, 3 months fewer), the likely case (the scenario as recorded), and a pessimistic case (sale 10% lower, 6 more months, as in a late eviction), each with its profit, its return on total cost, and the return compounded to a year. A lot that reaches the target but loses money in the pessimistic case is a risk to weigh, not worthwhile, and the reason names the loss.

Why: the analysis guides of the group's legal advisor ask for at least 20% in the likely case and no loss in the pessimistic one, and compare deals by their yearly return. The shifts are the steps the sensitivity table already uses, so the cases stay readable next to it. They are fixed for now and shown under the table.

### D-74 The template covers the legal advisor, the documents, and the eviction

The cost template gains four lines: the legal advisor at 5% of the bid, certificates and documents at R$ 500.00, the eviction by agreement or lawyer at R$ 3,000.00, and the court fees and notices of the eviction at R$ 1,000.00. The two eviction lines count only when the sale terms do not say the property is vacant, and they sit with the carrying costs, so they do not lower the taxable gain. The group can change each one in its assumptions.

Why: the analysis guides of the group's legal advisor charge 5% of the bid, half the first business day after the auction and half after the possession, and put the documents, court fees, and notices on the buyer. The course gives R$ 3,000.00 for an eviction lawyer as its example and leaves the eviction out of the deductible costs. The documents and court fees are starting hypotheses with no source, so they stay marked as system defaults.

### D-75 Debts carry a chance, the record a risk level, and the extrajudicial notices are checked

Each debt shows how likely it is to fall on the buyer and why: high when the notice puts it on the buyer, low when the bid pays it, medium for a condominium debt or a laudemium the seller should pay, because the first follows the property and the registry may ask for the second, low for the property tax of a judicial sale, which the bid covers, and low for the rest.

The reading of the record sums its alerts in one risk level: high with a blocking alert, medium with a warning, low otherwise. In an extrajudicial sale a missing notice to purge the default blocks the verdict, a missing notice of the auction dates warns, and an unanswered one leaves a note. A foreiro property warns about the laudemium and the yearly fee, and debts gain the fire fee, the social security of a construction, and the laudemium.

Why: the analysis guides of the group's legal advisor rate each debt as low, medium, or high and close the reading of the notice and the record with one risk level. The course names the notices of Law 9,514 as the points a debtor uses to annul the auction. Aracaju has many plots on navy land, which pay a laudemium on every transfer. The rules repeat what the course and the guides teach and stay points for a lawyer.

### D-76 Comparable listings suggest the sale price

A member records listings near the lot with the link, the asking price, the area, the date of the check, and whether the listing is in the same building, street, or neighborhood. The lot shows the count, the median price per square meter, and the range, warns when there are fewer than three, and suggests a sale price: the median times the area of the lot, less 10% of negotiation on the asking price. One click saves that price as a hypothesis whose source names the count of listings.

Why: the analysis guides of the group's legal advisor build the sale price from listings in the same building, then the same street, then the same neighborhood, use the median, and take 10% off the asking price. The listings stay as links the group can open again, and nothing is read from the listing sites.

### D-77 The screens move to React with Base UI and Motion

The owner chose React 19 for the screens, with Base UI for the behavior of the controls and Motion for the animations, in place of Solid 2.0 (D-64). Base UI ships no styles, so the look still comes from `main.css` and the tokens of the canvas. React Router serves the routes, and the Worker, the API, and the database stay as they are. The React and jsx-a11y plugins of oxlint run on the client and its tests.

Why: the owner wants the app polished, fluid, and animated in the colors of the canvas. Base UI brings tested keyboard, focus, touch, and screen reader behavior for selects, dialogs, drawers, and menus, and Motion brings exit and layout animations. Both are maintained by teams and exist for React, while the Solid ports have a single maintainer and little use.

### D-78 Sent lists stay 90 days, compressed in D1

The browser compresses each CAIXA list it sends with gzip and uploads it before it closes the import. The Worker keeps it in D1, encoded as text, for 90 days, and the history of imports offers it for download while it lasts. An upload past 1.4 MB compressed is refused, and the import goes on without the file. Each upload marks the files past 90 days as deleted and clears their content, so the row keeps who sent the list and when (D-99).

Why: the CAIXA site keeps no old lists, so the file lets the group check a rejected line against the original or read an old list again after a fix in the importer. A state list compressed is a few hundred kilobytes, below the 2 MB limit of a D1 row, so it needs no R2 bucket, which would have to be turned on in the account.

### D-79 The triage columns are the funnel

The code calls the columns a lot moves through the funnel, so the column type is `FunnelColumn`, the feature folder is `features/funnel`, the screen lives at `/groups/:groupId/funnel`, and the database column is `funnel_column` (migrations 0019 and 0030). No older address leads to it. The design system keeps the generic Kanban, whose board and columns know nothing of lots.

Why: "board" named the drawing, not the process. Funnel names the stages a lot goes through from triage to the bid matches the name the screen shows, and leaves the Kanban free to draw any board.

### D-80 Rural, parking space, and unidentified are property kinds

A lot can be rural, a parking space, or of a kind not identified, besides apartment, house, plot of land, commercial, and other. The CAIXA importer and the reader of a listing recognize a farm, a country house, or any rural property, and a parking space or a garage box, and a CAIXA description with no known word is unidentified instead of other. A new lot starts unidentified. Only built urban kinds use the city price and the renovation per square meter of the group.

Why: the old screens list these kinds, and a farm or a parking space priced by the square meter of an apartment gave a sale price and a renovation far from the truth. Unidentified tells the group that nobody read the kind yet, while other says somebody did and it fits no list.

### D-81 Neighborhood suggestions come from the group

`GET /api/groups/:groupId/neighborhoods/:state/:city` answers the neighborhoods of that city found in the lots of the group and in its prices per square meter, for members of the group only. It refuses a state that is not two letters and an empty city. A name is matched without case or accents, and the spelling used most wins, preferring one in mixed case with accents on a tie.

Why: no public service lists the neighborhoods of every Brazilian city, and the names the group already used are the ones its filters and prices must match. One spelling per neighborhood keeps the filter from splitting a name written in capitals without accents, as the CAIXA list writes it, from the same name typed by a member.

The field shows the names in a Base UI Autocomplete wrapped by the design system: the list opens as the member types or presses the down arrow, the arrows and Enter choose a name, and the list never limits what can be typed. The owner allowed `@base-ui/react/autocomplete` in the client packages for this.

### D-82 Archiving hides a lot without touching it

An archived lot keeps its column, its scenario, its votes, and its history. The opportunity records when it was archived and by whom (migration 0020), the funnel and the daily moves skip it, and a manual move refuses it.

`POST /api/groups/:groupId/archive`, `POST /api/groups/:groupId/move`, and `POST /api/groups/:groupId/restore` take from 1 to 50 lots of the group without repeats, and the whole request fails when one lot is outside the group, archived (for a move), or needs a reason. Archiving keeps the lots already archived and restoring keeps the active ones, and both answer how many changed.

The list of lots has a status filter with active and archived lots, which a member can combine. It starts on active lots and writes `status=archived` in the address when it changes, so the old `/groups/<id>/archived` page now opens the list with the archived lots.

The API lists every status when the query names none, as every other filter does, so the app asks for `status=active` when its address names no status, and choosing no status in the filter means every status. An archived lot shows an archived badge and who archived it and when, in place of the triage buttons.

With only active lots chosen, the selection bar offers to move and to archive. With only archived lots, it offers to restore. With both, move and archive stay disabled and say that the choice mixes them. The summary of the day, the ranges of the filters, and the count of lots in the header count active lots only.

Why: the old screens ask to clear a long list without losing what the group learned. Keeping the column means restoring a lot puts it back where the group left it, and refusing the whole request keeps a bulk action from moving only part of the selection. The owner asked for archived lots as a filter of the same list instead of a page of their own, so the filters, the search, and the batch actions work on them too.

### D-83 The list owns what it filled

`POST /api/opportunities/:opportunityId/lot` takes the fields of a new lot and saves the lot with them. A lot registered by hand accepts any change. On a lot from the CAIXA list, every part the list filled and the link are locked, so the request fails with the problem `locked` when it changes one of them, and the parts the list left empty can be filled. A member who disagrees with a value of the list records the field with its evidence on the lot page instead (FR-05).

Why: the next import compares the lot with the list again, so a hand edit of a value the list owns would be overwritten or would hide a change of the list. Recording a field keeps who said it and why, and the import respects a confirmed field.

### D-84 Members are admins or partners

Each membership carries a role, admin or partner (migration 0021), and the creator of each group starts as its admin. `POST /api/groups/:groupId/assumptions`, `POST /api/groups/:groupId/invitations`, `POST /api/groups/:groupId/members/:personId/remove`, `POST /api/groups/:groupId/members/:personId/role`, and `POST /api/groups/:groupId/name` answer `admin-only` to a partner, and a change that would leave the group without an admin answers `last-admin`.

The settings, lot list, and funnel answers say whether the viewer is an admin, so the screens hide the admin actions from partners.

Why: the old screens show admins who edit the group, invite, and remove members, and partners who only see. Keeping at least one admin means somebody can always manage the group.

### D-85 A person joins a group by accepting an invitation

`POST /api/groups/:groupId/invitations` records a pending invitation for an e-mail (migration 0022) in place of adding the person at once, and `POST /api/groups/:groupId/invitations/:invitationId/cancel` cancels it. `GET /api/invitations` lists the pending invitations for the e-mail of the person signed in, and `POST /api/invitations/:invitationId/accept` or `/decline` answers one.

Only the person with that e-mail sees or answers an invitation, and an answered or canceled invitation cannot be answered again. When the e-mail binding of the daily summary is set, the invitation is also e-mailed through it, and the invitation keeps whether the e-mail was delivered, failed, or was not sent because e-mail is off (migration 0024).

`POST /api/groups/:groupId/invitations/:invitationId/resend` sends it again. Cloudflare only delivers to verified addresses, so an address outside that list shows as failed.

Why: the old screens show a pending invitation that the person accepts or declines, and nobody should enter a group with money at stake without agreeing to it.

### D-86 The approved ceiling is a frozen number

A vote on the subject "set the ceiling" stores the group ceiling of the lot at the moment of the vote (migration 0023), computed by the API. The votes for one number are tallied with the rule of the subject, and the latest number that passed is the approved ceiling, with the time of the vote that made it pass.

A new number reopens the decision without erasing the approved one. A bid records the approved ceiling when there is one, so "above the ceiling" means above what the group agreed. A lot with no ceiling answers `ceiling-missing`.

Why: the old screens show "approved on 12/03, number frozen". A ceiling that moved with every change of a cost line would let a bid drift above what the partners agreed to, and a number typed by one member could differ from what the others saw.

### D-87 The gallery shows only the photos that load

The lot answer carries a list of photos, each with its link, its origin, and when it was read. The list holds the first photo of a CAIXA lot, the address the import already builds, which ends in `21.jpg`. The answer also carries the next addresses of the same series, from `22.jpg` to `40.jpg`.

The browser tries them one at a time in a hidden image, adds each one that loads to the gallery, and stops at the first that fails. A lot from another source, or a photo address outside that pattern, gets no addresses to try.

Why: the old screens show many photos of a lot, but the CAIXA list has no photos, and the listing page could not be checked from here, because the CAIXA site refuses data centers. Only the browser of the member reaches the CAIXA photos, so it is the one that can tell which addresses exist.

A photo appears only after it loads, so the gallery never shows an invented photo, and stopping at the first failure keeps a lot with one photo at one extra request. The limit on the photos bounds the requests when the numbering has no gap.

### D-88 The reach of the group assumptions

The group page tells how many active lots take at least one value from the group assumptions. A lot counts when the group saved a return target, which every ceiling uses, when the lot has no months to sale of its own and the group saved them, or when a cost line or the estimated sale price of the lot would differ without the group values. Archived lots never count. A value equal to the default of the system still counts when it comes from the group, because its source changes.

Why: the old screens show "affects 41 lots" next to the group assumptions, so an admin knows how far a change goes before saving it.

### D-89 The search of the lots is its own filter

The search box of the lots page writes the `search` parameter, which the API matches, without regard to case or accents, against the lot number, the neighborhood, and the record number. The neighborhood of the filters sheet stays a separate filter. When the search finds nothing, the page names the term and clears only the search, keeping the other filters.

Why: the box promised "lot, neighborhood or record" but filtered only the neighborhood, so searching a lot number found nothing. The old screens show the empty search with the term and a way to clear it.

### D-90 The group page shows only what belongs to the group

The group page shows the group itself: its name and members, the invitations, the assumptions and how many lots they reach, the latest decisions, and the pilot metrics. The ceiling of a lot, the pocket that limits it, the effect of a new target on that ceiling, and the reviews a lot still needs stay on the page of each lot.

Why: the old screens show those panels on the group page with the numbers of one lot, but a group follows hundreds of lots and no single lot speaks for all of them. The owner agreed to keep them on the lot page.

### D-91 Reading a link fills the form at once

When the reader finds values in a link or a pasted text, it fills the fields of the new lot directly and names the source of each value next to the field. The member reviews the form and saves it, and can change any filled value before saving.

Why: the old screens show one "Accept" button per value. The owner chose to keep the direct fill, which asks for one review of the whole form instead of a click per field.

### D-92 An expired session keeps no draft

When the session expires, the page asks the person to sign in again and does not keep what was being typed. The old screens promise a draft saved on the device, and the page leaves that promise out until a draft exists.

Why: the sign-in through Cloudflare Access lasts long and registering a lot takes a few minutes, so a lost form is rare. The owner agreed to leave the draft for later.

## Process

### D-70 The atelier guardrails apply here

The lint, format, sort, source, and commit checks from the atelier repository apply to Knockdown, plus a check for the Clean Architecture dependency rule. See [coding-standards.md](coding-standards.md).

Why: the owner asked for the same guardrails.

### D-71 Regression tests reproduce every PRD number

Every worked example in [product-requirements.md](product-requirements.md) has a test that reproduces it to the cent.

Why: the numbers are the product.

### D-93 Pull request titles follow Conventional Commits, commits are free

Commit messages may say anything. The title of a pull request must start with a Conventional Commits type from the README, and CI checks it on every pull request. Nothing checks the history of commits.

Why: the owner wants the type on the change that reaches `main` through a pull request, not on each step of the work. A commit with the type `chore` had turned every run on `main` red, since the old check read the whole history.

### D-94 The app talks only to our Worker

The browser sends every request of the app to the Worker under `/api`, and the Worker is the only part that calls an outside service, such as the CAIXA site, ViaCEP, BrasilAPI, or IBGE. The client calls `fetch` only in its transport and only with a path from `source/contract/endpoints.ts`. A link the person opens in a new tab, such as a map search, is not a call of the app.

The lot photos are the one exception: the browser loads them from the CAIXA site, and the page policy allows that host for images. The Worker tried to serve them for a few hours, and every photo came back unavailable, because the CAIXA site refuses requests from data centers, as it refuses the download of its lists.

Why: one intermediary keeps the keys, the retries, the caching, and the access rules in one place, keeps outside hosts out of the page policy, and lets a provider change without a new release of the app.

### D-95 Business rules run on the server

The Worker decides every business rule: what a lot is worth, which moves, votes, and status changes are allowed, which fields are locked, which tasks and checklists apply, and every derived number. The API answers each view with those results already worked out, and the app only shows them and sends what the person asked for. The client may import enums, types, and literal constants from the domain, never its functions, and `source/checks/client-domain-rules.ts` fails on any call.

Why: one place decides, so the phone, the laptop, and the daily job always agree, a rule changes without a new release of the app, and nothing in the browser can be bypassed.

### D-96 Every window has an address

Opening a window adds its own name to the address of the page the person is on, as in `?new-debt`, without leaving it, and closing it removes that part. A window with something to say has a value, and the others have none.

| Address                             | What it opens                                     |
| ----------------------------------- | ------------------------------------------------- |
| `?new-debt`                         | The form of a new debt                            |
| `?edit-bid=<bid>`                   | One bid                                           |
| `?field=floor`                      | One field of the lot                              |
| `?move=<lot>,<lot>`                 | The lots to move                                  |
| `?move-reason=<lot>,<funnel stage>` | The reason to move one card to that stage         |
| `?photos=3`                         | The third photo, and `?photos` opens on the first |

An address with that name opens the window, so it can be shared and survives a reload. `WindowName`, in `source/contract/app-addresses.ts`, lists every name, and a test fails when one is also the name of a filter or of the lot tab. The page takes an unknown name or an invalid value out of the address without a warning, and keeps the valid parts.

The screen loads the next pages of the list until it finds the lots to move, and the gallery waits for the photo while the next ones load. A lot to move that no page of the list shows, such as an archived one, or a photo past the last one is an invalid value.

A confirmation of a deletion or of discarding changes has no address: it only makes sense right after the click that asked for it. Every other window must name its own, and the old `/opportunities/<id>/edit` address now opens the lot with `?edit-lot`. The address is replaced, not pushed, so the back button leaves the page as before.

When the session expires, every window closes and leaves the address. Only one window on the page may hold a name at a time, because a closed window removes its part of the address. A list therefore has one set of action windows for all its rows, and the window receives the lots it acts on.

Why: the owner wants every window reachable by a link without changing the page under it. Replacing the address keeps a save that moves to another page from bringing the person back.

### D-97 Notifications in the header, live through a Durable Object

A bell in the header counts what other members and Knockdown recorded in the groups of the person since they last opened it, and opens a sheet that lists it. The read marker is a column of the person in D1. The bell asks the API again every minute, and right away when the live socket says something changed.

The socket goes to one `LiveHub` Durable Object per person, which keeps it with the hibernation API, so an idle socket costs nothing. After a change that worked, the Worker tells the hub of every other member of the groups of the person who made it, and the daily job tells every member. A request that changes nothing for them, such as marking a notification as read or simulating another group, tells nobody.

The hub sends only the word `changed`, and the data still comes from the API. The bell answers the first signal at once and gathers the ones that follow within a few seconds into one request, so an import in parts does not make every other member ask once per part. The strip "O que mudou" left the lots screen, and undoing an automatic move now happens from its notification.

A person never sees their own changes, and only the admins of a group see its invitations and role changes. The sheet shows 30 notifications at a time and loads the next 30 when its end comes into view, asking for the ones older than the last shown, so new notifications arriving meanwhile do not repeat or skip any. The count of the bell covers the newest 30.

Why: the owner wants to know what the others did without reloading a page. One hub per person lets a person in several groups keep a single socket, and sending only a signal keeps the rules and the permissions in the API (D-95).

### D-98 Forms come from schemas in the contract

A form whose fields map one to one to a request is a Valibot schema in `source/contract/forms.ts`. Each check of a field carries the problem the API answers when it fails, and the type of the request comes from the schema. The API reads the body through the schema with `bodyFields`, and any other failure answers `request-body`.

The app reads the fields with `formFields` (kind, required, maximum length), draws them with `FormFields`, and builds the request with `formRequest`. The domain, application, and contract layers may import Valibot (D-101). The visible texts of each field stay in the copy, and data that depends on the item, such as a locked field, comes in the answer of the API. The pilot covers the dialogs to create a group, rename it, and invite a member.

Why: the API knows the fields and their rules, so the form and the validation cannot drift apart. Valibot was chosen over Zod because it is modular, so only the checks in use reach the bundle of the app. The Worker serves the app, so both ship in the same release, and the definition travels in the bundle instead of in one more request before each dialog opens. It keeps the request types checked by the compiler, and an open tab never receives a kind of field it cannot draw.

### D-99 Every row records its author, and people's deletions only mark rows

Every table has `created_at`, `created_by`, `updated_at`, and `updated_by`. A repository writes them on every insert and update from an `AuditStamp` that the use case builds with `auditStamp(ports, actor)` or with the time it already took. A row written by the system, an automatic activity or a card the daily job moves, keeps `NULL` as its author.

The tables people delete from, `bids`, `comparables`, `cost_lines`, `deal_members`, `debts`, `import_files`, `list_searches`, and `memberships`, have `is_deleted`: removing a row sets it to 1 and stamps the update, every read skips it, and adding the same key again brings the row back. Only `notification_states` still deletes, because reading every notification clears the states and they hold no work of anyone.

The check in `source/checks/sql-audit-rules.ts` refuses a statement that inserts without the audit columns, updates without the stamp, deletes elsewhere, or reads a marked table without skipping deleted rows. After every test, a hook fails the test when any row lacks a time or, outside the system rows, an author.

Why: the group needs to know who changed what and when, and a deletion by mistake must stay recoverable. Neither shows in the interface.

### D-100 The app checks every answer of the API against a schema

Every JSON endpoint in `contract/endpoints.ts` picks the Valibot schema of its answer from `contract/answer-schemas.ts`. Each schema lives in the module that owns its type, and the type comes from the schema (D-101). The client loads the map of answer schemas on the first call and reads each answer with `answerFrom`. An answer that does not fit fails with `outdated-page`, which asks the reader to reload. The test client reads answers through the same schemas.

Why: the app and the Worker share the contract, but during a release an open tab can still run the previous version against the new Worker. Reading an answer as a type without checking it would let a changed shape reach a screen. With the schemas, linting with type information also finds no unchecked `any` left in the code.

### D-101 Data types come from their Valibot schemas

Every type that travels in an answer of the API is a Valibot schema, and the type is `InferOutput<typeof schema>` next to it, in the module that owns it: a lot in `domain/lot.ts`, an opportunity in `application/stored-records.ts`, a view in `contract/api.ts`. The domain and application layers may import Valibot for this.

A list that the code must not change is `pipe(array(item), readonly())`, and an optional field is `exactOptional` unless it also accepts `undefined`. The first script carries the schemas of the domain modules it loads for their enums, within the budget of D-103.

Why: a type and its schema written apart said the same thing twice and could drift. With the schema as the source, the check of an answer and the type the code uses cannot differ.

### D-102 The address is the source of truth of the app

Every state of a screen that a person could want to send lives in the address: the route, the group, the filters, the order, and the window that is open (D-96). The screen reads that state from the address, and every change that matters goes through a navigation. A component keeps local state only for what is not worth a link, such as the choices of a dropdown before it closes or the text being typed, and a dropdown of filters applies its choices once it closes.

Why: a member can share a link to a list with filters or to an open window, and whoever opens it, or reloads the page, sees the same thing. One place holds the state, so the screen and the address never disagree.

### D-103 The first load has a budget for each part

`pnpm run check` builds the app and fails when a part is over its budget. Scripts and stylesheets count gzipped, and fonts count as they are, since woff2 is already compressed.

- The first script, with the scripts the page preloads: 130 kB.
- The first stylesheet: 10 kB.
- Each chunk loaded on demand: 45 kB.
- Each font file: 35 kB.
- The first load, the first script and the stylesheets plus every font: 205 kB.

Each budget sits at the next 5 kB above the size it guards that leaves about a kilobyte to grow, so growth shows up early without failing every small change. The chunk budget leaves more room, because a new shared control lands in a chunk several screens share.

Code the first screen does not need loads on demand: the screens, every routed dialog, the request checks, the answer schemas, the screen texts and the subjects of the copy no shell part shows, the toasts, which load with the first one, and the tooltip, which loads when a pointer rests on a control or the keyboard reaches it for the first time.

A dialog that lives in the shell loads with its frame, since its trigger alone would bring the dialog parts of Base UI into the first script. The group menu and the account menu of the app bar load right after the first script, behind a look-alike trigger from the button primitive. A press on that trigger before the menu arrives opens the menu as soon as it loads. Lowering a budget needs no decision. Raising one needs the owner.

Why: the first script had grown to 218.8 kB against a 220 kB budget, and nothing watched the stylesheet total, the fonts, or the sum. A budget per part names the part that grew.

### D-104 Every field has a limit, set by its kind

Every field the API accepts has a limit, and the limit comes from the kind of the field, never from its domain: a description has the same maximum in a lot, a debt, or a review. The kinds and their limits live in `source/domain/field-limits.ts`.

- Texts: a name 60 characters, a code such as a record number or an identifier 60, a line such as an address, a city, a label, or a reason 200, a description such as a note, a rule, a scope, or a source 2,000, a link 2,000, an email 254, a date 10, a time 5, a state 2, and a pasted page 400,000.
- Numbers: an amount from 0 to 1 billion reais, a signed amount of the same size either way, an area up to 100,000,000 square meters, a percentage from 0 to 100, a count from 0 to 99, and a year from 1900 to 2100.
- Lists: at most 50 items.
- Choices: only the members of their enum.

Each request is a Valibot schema built from these kinds, so its limits sit in the schema. A test walks every request schema and fails on a text without a maximum length, a number without a range, or a list without a maximum count, and another fails when a code a schema can answer has no text in the app. Data that comes from outside, such as the CAIXA list, is cut to the same limits before it is stored.

The screens hold the same limits: every free-text field of the design system needs a maximum length, every formatted field takes one from its format, the search box and the filters read from the address keep to the line limit and to 50 places, and a form built from a schema reads its maximum from it. A new field picks a kind, and a new kind or a new limit needs the owner. The display name grew from 40 to 60 characters to match every other name.

Why: a field without a limit lets one request store any amount of text and breaks the screens and exports that expect sane sizes. Limits by kind keep fields of the same kind alike everywhere, so the app, the API, and the owner deal with one rule per kind instead of one per field. The longest values stored in production when this was decided fit well within them: a description of 706 characters and an address of 80.

### D-105 A request reads each record once and stays within the D1 query limit

The API keeps the reads of a request and serves the same read again from memory until the request writes, and any write clears what it kept. The repository methods that only read are named in `source/application/read-cache.ts`, and every other method counts as a write. Moving up to 50 lots settles their cards in one pass over the group records instead of one lot at a time. Activity reads use indexes that keep the newest first, and a test fails when one of them scans or sorts the table.

Why: a vote or a cost line read the same lot, the group, and the deal three times, once to change it, once to settle the card, and once to answer with the lot page, and passed the 50 D1 queries a Free plan request allows. A move of 50 lots needed close to 1,000. A test now sends the lot page, a vote, a cost line, and a move of 50 lots through the API and fails when any of them passes its limit of round trips, far below what the plan allows, counting a `db.batch()` as one query, as D1 does.

### D-106 A list answers only what its screen shows

The lot list, the funnel, and the daily summary each have a view of their own in the contract, with only the values their screen draws: `listedLot` and `funnelLot` in `source/application/listed-lots.ts`, and `todaySummary` in `source/application/digest.ts`. The lot page is the only answer that carries the whole analysis.

A list judges its lots with `judgeRecords`, the same function the lot page uses, so a verdict never differs between the two, and it skips the tables that only the lot page reads, such as the checklist answers, the reviews, and the versions. The import screen has its own endpoint with the kept files and the latest imports, so it does not judge the lots of the group.

Why: every row used to carry the whole analysis of its lot. With the lots of the performance requirement, the funnel answered over 6 megabytes, which a phone downloaded, parsed, and checked to draw a few lines per card, and the Worker spent most of its CPU on values no screen showed. A test compares each answer with its schema and fails when one grows past its size per lot.

### D-107 A request asks for its records together

A use case reads everything it needs in one `Promise.all`, and waits only when a read depends on the answer of another. The repositories go through `gatheredDatabase`, which collects the reads asked for in the same step and sends them to D1 as one `batch`.

When a batch fails, each of its reads goes alone, so a read that fails refuses only itself. The verdict of a lot reads only what it compares: the prices and areas of the neighborhood come out of the stored lots inside the query, not as whole lots.

Why: the Worker asked for one table at a time, so a lot page made over twenty trips to the database, one after the other, and the notifications made one per lot. Every trip costs the distance to D1. A test counts the trips of each screen and of each change and fails when one passes its limit, or when the number grows with the lots.

### D-108 A visit downloads little and waits for nothing twice

`index.html` paints the app bar and preloads the main font, so the page shows something before the first script arrives. `screen-start.ts` then asks for the script and the data of the screen in the address before React renders.

The screen takes that answer once, through `startRead` in `api/transport.ts`. A failure, a change made in this page, or a few seconds without a taker discards it, and the screen asks again. The onboarding draws a bar of its own, so whoever opens its address sees the app bar first.

Vite groups what several screens share into a few chunks, named in `vite.config.ts`, and keeps the libraries of the first script apart from the code of the app, so a release leaves them in the browser. The parts of the design system built on Base UI have a chunk of their own, so a screen of plain text, like the terms, does not download the dialogs and the menus. The build adds one rule per built file to `_headers`, and the browser keeps each of those files for a year without asking.

The fonts live in `source/client/fonts`, so the build puts their content in their names too, and a changed font reaches the person at once. The rules never cover the whole assets folder, because a missing file answers the page, and the browser would keep that page under the name of the script. Cloudflare reads a hundred rules, so the largest files get theirs first.

Why: a visit asked for more than seventy files, one group after the other, and the list of a screen started only after all its scripts had run. On a phone the page stayed blank until the first script ran, and a second visit asked again for every file.

### D-109 A long list draws only what changed

The drag, the open menu, and the move in progress of the funnel live in stores outside the state of the screen, and a card or a lane reads only the value it draws. The board and the discarded sheet each mount one move menu, which follows the card it was opened from to another lane, and a menu opened inside a dialog or a sheet sits right above it. A lane shows its first cards and more as its end comes near, and a card the person just moved always shows.

Whoever goes back to the funnel from a lot finds each lane with the cards it had. When the board loads again, a lot with the same content keeps its earlier object, so its card is not drawn again. The place a person gave a card wins over the loaded one only while the move waits for its answer, and a refused move leaves the card where the last loaded board has it.

Why: with a few hundred lots, each step of a drag, each menu, and each change of a filter drew every card again. On a phone the drag lagged behind the finger, and the screen did not answer while a page of lots was added.

### D-110 The list of e-mails that can enter lives in Knockdown

Cloudflare Access proves who the person is, and Knockdown decides whether that e-mail may enter. The e-mails live in `access_emails` (migration 0033), and every request of an e-mail outside the list answers `not-allowed` with status 403 before a person record is created. The live socket checks the same list.

The people in the `ACCESS_ADMINISTRATORS` variable of the Worker always enter and are the only ones who see the `/access` screen, which adds and removes e-mails. To anyone else, its routes answer not found. Being the admin of a group gives no right over the list, since any person can create a group. The migration fills the list with everyone who had already entered and with the pending invitations, so nobody loses access.

Why: adding a partner needed a change in the Cloudflare dashboard. Changing the Access policy through the Cloudflare API would leave in the Worker a token that can edit the sign-in of the whole account. A list in D1 needs no token, and a removal holds from the next request instead of waiting for the Access session to end.

### D-111 The home page and the privacy policy open without the sign-in

The build writes two static pages, `/site/about` and `/site/privacy`, with their own stylesheet at `/site/site.css`. They load no script and call no API. Cloudflare Access leaves only `/site/*` and `/favicon.svg` public, and everything else stays behind the sign-in. The text lives in `source/client/texts/public-pages.ts`. A change to what Knockdown stores or shares also changes the privacy policy and its date.

Why: Google only publishes the consent screen with a home page and a privacy policy that open without a sign-in. While it is not published, only the test users of the Google project can sign in, even with their e-mail in the access list (D-110).

## Inputs needed from the owner

1. Stay on the Workers Free plan for now, and turn on Workers Paid when a page of the group fails with the CPU limit. See [operations.md](operations.md#plan-limits).
2. Save the group target with "Alvo do grupo" on the lots page. Until then, the verdicts use the system defaults and the cards do not move on their own.
3. To receive the daily summary by e-mail, follow [operations.md](operations.md#daily-summary-by-e-mail).
4. After the first daily run, read the CAIXA list check on the import screen and say whether the download worked, so the automatic import can be built or dropped. The CAIXA firewall refused the download from a data center during development, so a refusal is likely.
5. Open a CAIXA lot with many photos and say whether the gallery shows them all, so the address series of D-87 can be confirmed or changed.

The purchase structure, the income tax rate, and the breakdown of the R$ 33,574.11 stay open as tasks and lines on each lot, where the group settles them with its lawyer and accountant.
