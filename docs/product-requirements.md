# Product requirements

Version 1.0. This document replaces the Portuguese PRD v0.6. Every requirement below is decided. The reasons live in [decisions.md](decisions.md), referenced as D-01 and so on. Brazilian terms are explained in [glossary.md](glossary.md).

## 1. Summary

Knockdown helps a small invited group of partners buy real estate at Brazilian auctions. It brings lots in from the CAIXA state list or by hand, keeps the evidence behind every number, turns the group's cost spreadsheet into a cost sheet with visible formulas, finds the bid ceiling and the break-even points, splits every amount between the partners to the cent, and moves each lot across a funnel on its own when a rule is met.

People only step in for what a machine must not do: legal or tax judgment, inspections, group votes, and the bid itself.

Knockdown never places bids, never holds money, and never gives legal, tax, or investment advice.

## 2. Goals and non-goals

### Goals

1. Find and track CAIXA lots without opening each listing by hand.
2. Make every value traceable to its source, author, and time.
3. Guide diligence by sale type.
4. Compute the bid ceiling, total cost, profit, returns, and break-even points with visible formulas and editable assumptions.
5. Show gaps, high risk, and the need for professional review before a decision.
6. Let a group analyze, decide, and buy together, with each person's part clear from the bid to the sale.

### Non-goals

- Legal, tax, accounting, engineering, or appraisal opinions.
- Guarantees about price, condition, occupancy, debts, financing, court outcomes, or eviction time.
- Placing bids, paying, registering, or filing on anyone's behalf.
- Contacting sellers, auctioneers, agencies, lawyers, occupants, or anyone else.
- Investigating occupants by deception, trespass, surveillance, or unauthorized approach.
- Getting around terms of use, access controls, captchas, or rate limits.
- Treating secondary market listings as auction offers.
- Holding, receiving, or moving the group's money, or offering shares of a deal to anyone not invited.

### Automation principle

Every repetitive and reversible step runs on its own when the source allows it: reading an imported list, matching lots, recording changes, applying saved searches, filling checklists, recalculating, moving cards, and logging what happened. A person is asked only when sources conflict, confidence is low, access needs authorization, a professional must judge, or the group must decide. A blocked step never stops the others. It becomes a task with a reason and a manual path.

## 3. People and roles

| Role             | Needs                                                               | Can do                                                                 |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Member           | Compare lots, costs, time, and return, and know what is unconfirmed | Everything in the groups they belong to                                |
| Bidder           | Place the group's bid on the auctioneer's site and record it        | Record bids for the group, never change shares or the ceiling alone    |
| Group creator    | Start a group for an opportunity and invite people                  | Add members by e-mail, set the share mode and the rules with the group |
| Professional     | Review documents, taxes, or the building                            | Nothing in the tool. A member records the review with name and scope   |
| Signed-in person | Reach the tool through Cloudflare Access                            | See only the opportunities of their groups and the shared import inbox |

## 4. Release scope

The first release (v1) contains the requirements FR-01 to FR-33. The later requirements LR-01 to LR-10 are planned in [implementation-plan.md](implementation-plan.md) and wait for the conditions written next to them (D-02).

## 5. Functional requirements

Each requirement lists its acceptance checks. The checks are written so a test can prove them.

### FR-01 Saved searches

A member saves searches with a name, states, cities, property kinds, sale types, a maximum price, and a minimum discount. Any filter may be empty, and an empty filter matches everything. There is no default city (D-03).

- A search for Aracaju, SE can change to several cities, a whole state, or no place filter while keeping its other filters.
- A lot whose city cannot be read is listed as "location pending" and matches only searches without a city filter.

### FR-02 CAIXA list import

A member uploads the CAIXA state list file (D-05). Knockdown reads it, validates the header, and for each row either creates a lot, records a new version when the price, appraisal, discount, sale type, or an area changed, or leaves it untouched. Rows that cannot be read are listed with the reason and never guessed. Each new lot that matches a saved search enters triage.

- Importing the same file twice creates nothing the second time.
- A price change creates a version that keeps the previous price, the new price, the file name, and the import time.
- A lot that disappears from a later list of the same state is marked "not in the latest list" without being deleted.
- A file with an unknown header is rejected with the list of expected columns.
- The browser sends the file in parts, so every request stays small (D-49). A part that fails is sent again, an import that stops keeps the parts already saved, and sending the same file again completes it.

### FR-03 Manual opportunity

A member creates an opportunity from any source by typing the fields of FR-04 and the source link. Each typed value starts as "reported" with the member as author (D-06).

- A manual opportunity without a source link is saved and shows a task to add the link.
- A member edits a registered lot from its page with the same form, filled with what the lot holds (D-83). Every part of a lot registered by hand can change. On a lot from the CAIXA list, what the list filled and the link stay locked, and the member fills only what the list left empty. The API refuses a change to a locked part. Saving records a version with the author, the date, and the changed parts, enters the feed, and recalculates the verdict. Saving without a change records nothing.

### FR-04 Opportunity fields

An opportunity holds the source and its identifier, the address, neighborhood, city, state, property kind, private and total areas, bedrooms, bathrooms, the floor of an apartment, whether it has an elevator, parking spaces, sale type, auctioneer, auction dates and stages, the appraisal value, the minimum price per stage, the discount, the commission rule, payment rules, financing and FGTS acceptance, declared occupancy, declared debts, and the links to the auction notice and the property record.

- Financing and FGTS acceptance stay "not confirmed" unless a source for that specific lot says otherwise.
- A member records the sale terms with their source: the auctioneer, the date, time, and minimum price of each auction stage, the commission rule, the payment rules, financing and FGTS acceptance, the declared occupancy, and the declared debts. A stage stays open until its time in Brazilian official time (UTC-3), or until the end of its day when no time is recorded.

  The lot page, every row of the lot list, and every funnel card show the next open stage with its date, time, and the days left, marked when two days or fewer remain. Until a stage is recorded, a critical task asks for the auction dates, so a lot cannot be ready to bid without them. The dossier lists the terms.

- The original address text is kept next to any normalized city.
- The lot page shows the photos of the lot that load, with a counter, where each photo came from, and when it was read (D-87). The viewer opens over the page, the arrow keys move between photos, Escape closes it and returns to the cover, and a photo that fails to load leaves the list instead of showing an empty box.

  A lot from the CAIXA list shows the first photo of the CAIXA listing and the next photos of the same address series that load in the browser, and "Abrir no site original" opens the CAIXA page, because Knockdown does not copy the files. The cover sits at the top of the property summary card and shows "Ampliar" on the left and the counter on the right, and the pointer becomes a magnifier over it.

  The viewer shows the photo at its own proportion and the full width of the dialog, keeps the counter in the same corner of the photo, puts the arrows over it, and shows the origin on the left and the link to the original page on the right.

### FR-05 Evidence on every value

Every value has an evidence class, confirmed, reported, hypothesis, or missing, plus its source, author, and time (D-10). Confirming a value requires a source (D-11). A correction adds a version and keeps the previous one (D-13).

- No value shows as confirmed without a source.
- A missing value is never used as zero. A result that needs it shows "not calculated" and names the input.
- The history of a value lists every version with its class, source, author, and time.
- Each lot value shows its current class, source, author, and time. A member records a new version of a value with its class and source, and the dossier lists every lot value with its evidence.
- A value a member recorded stays when a later list does not change it. A list that changes it brings the new value back as reported, unless a member confirmed it, and the history keeps every version (D-18).

### FR-06 Changes and alerts

A new version of a price, a date, a payment rule, or the auction notice creates an alert in the activity feed and a comparison in the opportunity history. A later import never overwrites a confirmed value. It records the difference and opens a task.

- Changing the minimum price from R$ 100,000.00 to R$ 90,000.00 shows both values, the source of each, and the time of the change.
- When a list contradicts a confirmed value, the value stays, both versions show in its history, and a critical task asks the group to settle it.
- A member's new version of a lot value, a change to the sale terms, and a new document link also show in the feed with the parts that changed.

### FR-07 Diligence by sale type

Each opportunity gets a checklist for its sale type: judicial, extrajudicial under a fiduciary lien, direct or online sale, or isolated productive unit (UPI). The checklist always covers the auction notice, the property record and its liens, occupancy, IPTU, condominium debts, commission, payment rules, financing, area and regularization, and registration costs. Items that need a lawyer say so. No item reaches a legal conclusion on its own.

- Switching the sale type of an opportunity replaces the type-specific items and keeps the answers to the shared items.
- A member records a professional review with the profession, name, registration number, date, scope, and the assumptions it covers (D-12, D-16). Until a review covers each assumption that needs one, the lot has a task for that profession.

### FR-08 Tasks

Every gap becomes a task with a reason, the evidence it needs, a suggested person, and the results it affects. Open tasks never block other work. A critical task blocks the move to "Ready to bid".

- An opportunity without the property record link has a critical task "Add the property record".

### FR-09 IPTU and other debts

A member records the IPTU debt per year with principal, fine, interest, reference date, status (open, in installments, or in active debt), and source (D-15). Condominium, fire fee, construction social security, laudemium, and other debts have their own lines. Each debt shows how likely it is to fall on the buyer and why (D-75). Debts before and after the acquisition date are shown apart when the dates are known. Who pays them is always a hypothesis that a lawyer must review.

- An opportunity in a city without a connector shows the IPTU task with the manual steps, until a member records an IPTU line or answers the IPTU checklist item.
- The debts whose payer hypothesis is the buyer add up to one cost line, "Debts the buyer pays", in the regularization group, marked as a hypothesis (D-17).
- Recording any debt asks for a lawyer review of who pays (D-16).
- Once a bid is recorded as won, the debts are listed apart by year: before the acquisition, in the year of the acquisition, after it, and without a year.

### FR-10 Cost sheet

Each scenario has a cost sheet with one line per item and these columns: metric, formula, and result. A line belongs to a group: acquisition, regularization and possession, renovation, carrying, exit, or tax. A line is fixed, a percentage of the bid, a percentage of the sale price, a monthly amount, an income tax rate on the gain, or an aggregate to itemize (D-21). A line is paid before the sale or at the sale. Each line keeps its evidence.

- The reference example shows the R$ 33,574.11 as one line "to itemize" and states how much is itemized and how much is left.
- Adding a line of R$ 1,000.00 to the itemized part lowers the amount left to itemize by R$ 1,000.00 when the group chooses to split the aggregate.

### FR-11 Scenario results

A scenario shows the bid, every cost line, the total cost, the profit before income tax, the income tax, the profit, the return on total cost, the return on the bid, and the return on total cost compounded to a year over the months to the sale.

It also shows an optimistic, a likely, and a pessimistic case (D-73). Every result shows its formula and inputs. The income tax falls on the gain without deducting the carrying costs, such as the condominium fee and the IPTU, and the scenario lists the exemptions an accountant should confirm (D-69).

- The reference example shows a total cost of R$ 112,130.89, a profit of R$ 22,869.11, a return on total cost of 20.40%, and a return on the bid of 29.11%.
- Over 12 months the reference example returns 20.40% a year. Its optimistic case (R$ 141,750.00 in 9 months) returns 26.41%, or 36.68% a year, and its pessimistic case (R$ 121,500.00 in 18 months) returns 8.36%, or 5.50% a year, so it stays worthwhile.
- A return whose denominator is zero shows "not calculated".

### FR-12 Bid ceiling

The return ceiling is the largest bid whose profit reaches the target profit, found by bisection over cents (D-22). The default target is zero.

- With a target of zero, the reference example gives R$ 101,425.89.
- With a target of R$ 10,000.00, the reference example gives R$ 91,425.89.

### FR-13 Break-even points

The decision view shows how far the sale price can fall, how far the costs other than the bid can rise, and the bid limit (D-23).

- The reference example shows 16.94%, 68.12%, and R$ 101,425.89, labeled as calculations on hypotheses.

### FR-14 Sensitivity

The scenario shows the profit and the return on total cost at 80%, 90%, 100%, and 110% of the sale price, and with 6, 12, and 18 months to the sale when there are monthly lines (D-25).

- Changing the sale price recalculates every column of the table.

### FR-15 Deal ruler

The deal ruler is a bar over the sale price that shows the bid, the costs, and the profit, with the yellow hammer at the bid. A small ruler appears on every lot in the list. A large one appears on the lot page, where the hammer can be dragged or moved with the keyboard to simulate a bid. The ruler marks the group's pocket bid limit, the planned bid, the zero profit bid, and the sale price. After a short pause, the Worker recalculates the figures for the bid under the hammer (D-44).

- In the reference example, moving the hammer to R$ 56,425.89 shows that the bid fits the group's pocket, and moving it past R$ 101,425.89 shows a loss. Profit and return update on every step, also from the keyboard.
- The arrow keys move the hammer by R$ 100.00, and Page Up and Page Down by R$ 1,000.00.

### FR-16 Purchase group

An opportunity can have a purchase group with two or more invited members (D-30). Each member has a role, bidder or member, and a maximum contribution typed by that member. The share mode is equal, proportional to the maximum contributions, or typed percentages that add up to 100.00% (D-31). The group records its purchase structure, pending until a lawyer review is recorded (D-36), and a written rule for leaving before the sale (D-37).

- Typed percentages that add up to 99.99% are rejected with the missing amount.
- Exactly one member is the bidder.

Each member of a group is an admin or a partner, and the person who creates a group starts as its admin (D-84). Only an admin renames the group, invites a person, makes a member admin or partner, removes a member, changes the group assumptions, including the target, and changes the decision rules. A link to an admin action (`?action=invite`, `assumptions`, or `edit` on the group page) opens that form for an admin and tells a partner that the link is for admins and who the admins are.

A group always keeps at least one admin, so the last admin can neither step down nor be removed. A removed member loses access, and what that member recorded stays in the history. An admin invites a person by e-mail, and the invitation stays pending on the group page until the person accepts it, declines it, or an admin cancels it (D-85).

A person who signs in with that e-mail sees the invitations under Entrar com convite, with the group, who invited, the count of partners, and the date, and accepting opens the group page as a partner. A second pending invitation for the same e-mail, or an invitation to a member, is refused. When the daily summary e-mail is set up, Knockdown also e-mails the invitation, and the group page warns when that e-mail came back, so an admin can correct the address or send it again with Reenviar convite.

The group page names the admins next to the count of members and shows the admin actions only to admins. An admin who steps down is told that the admin actions left the screen. A group name has from 1 to 60 characters, both when the group is created and when it is renamed. Creating a group opens its page and says it was created.

A person deletes their own account from the account menu: the name stays in the history of every group with a deleted mark, the e-mail leaves the account, the person stops being a member and a voter, and the groups with nobody else are deleted. The last admin of a group with other members first makes someone else admin, and the page names those groups.

### FR-17 Splits

Every amount of the scenario is split by share with the largest remainder method, in cents, so the parts add up to the total (D-20). For each member the group view shows the share of the bid, the cash needed before the sale, the estimated profit, and the shortfall against the maximum contribution.

- When equal shares do not divide the cents, the first members pay the rest: the bid of the reference example splits into R$ 26,185.60, R$ 26,185.59, and R$ 26,185.59.
- Every split of every amount adds up to the total to the cent.

### FR-18 Pocket ceiling and group ceiling

The group view shows the pocket ceiling, the members who limit it, the money missing, and the pocket bid limit. The group bid ceiling is the lower of the return ceiling and the pocket bid limit, and the view says which one binds (D-32). The group can simulate another member count, share mode, or contributions without changing the saved scenario.

- With maximum contributions of R$ 40,000.00, R$ 30,000.00, and R$ 50,000.00 in equal shares, the pocket ceiling is R$ 90,000.00, member 2 limits it, member 2 misses R$ 7,376.96, and the pocket bid limit is R$ 56,425.89.
- With proportional shares, the pocket ceiling is R$ 120,000.00.
- The group bid ceiling of the reference example is R$ 56,425.89 and the pocket binds.
- The simulation page takes a share mode and any number of contributions, shows the pocket ceiling, the pocket bid limit, the group ceiling, and the split of each member, and never changes the saved deal.

### FR-19 Votes and decision rules

The group decides with votes. Each decision subject has a rule: everyone, a majority of people, or a majority of shares (D-34). Only an admin changes a rule, and a partner sees the rules without the way to change them. Each vote keeps its author, choice, time, and the rule in force.

- A decision with the rule "everyone" passes only when every member voted yes.
- A tie leaves the decision open and lists who has not voted.
- The group page lists the latest decisions of the group across its active lots, entering an auction and setting the ceiling, each with its lot, rule, votes, and outcome: approved with its date, rejected with its date, or open with who is missing.
- A vote on the ceiling carries the group ceiling the API computes at that moment, never a number the member types (D-86). Only votes on the same number count together, so a new number starts a new proposal.

  Once a proposal passes, that number is the approved ceiling, frozen even when the inputs change, until a later proposal passes. The lot page shows the proposal, who voted, and the approved ceiling with its date. A bid is judged against the approved ceiling when there is one. A lot without a ceiling refuses the vote.

### FR-20 Group triage

Each new lot that matches a saved search enters the triage queue. Members vote "analyze" or "discard" on the lot page. When the triage rule is met, the card moves on its own to "In analysis" or "Discarded" with the votes as the reason.

- In a group of 3, 2 "analyze" votes move the card to "In analysis" without any other action.
- A discarded card can come back through the funnel with a reason.

### FR-21 Funnel

The funnel has the columns Discovered, In analysis, Diligence, Ready to bid, Bid placed, Won, and Discarded. Each column shows its entry rule. A card moves forward on its own when the next rule is met and shows why. A member can move a card by hand, and moving back or discarding needs a reason.

On the funnel a member drags the card by its handle to another column, or presses the handle to choose the column from a list. A drop that needs a reason opens a short field on the card before the move. A long column shows its first cards and more as it scrolls, its count is always the full number, and a card the member just moved always shows in its new column. The list and the funnel show the same data.

| Column       | Entry rule                                                                      |
| ------------ | ------------------------------------------------------------------------------- |
| Discovered   | A lot matches a saved search, or the verdict of a card it discarded improved    |
| In analysis  | The triage rule passed, or the verdict is worthwhile while the triage is open   |
| Diligence    | The auction notice and the property record links are recorded                   |
| Ready to bid | No critical task is open, the ceiling is calculated, and the group voted to bid |
| Bid placed   | A bid was recorded as placed                                                    |
| Won          | A bid was recorded as won                                                       |
| Discarded    | The triage rule rejected it, the verdict is a loss, or a member discarded it    |

- Recording the property record link on a card in analysis that already has the notice link moves it to Diligence and logs the reason.
- A card that a member moved back or discarded stays where the member put it. Automatic moves start again when a member moves it forward or resumes them (D-08).
- The feed offers to undo the latest automatic move of a card while the card is still where that move put it. Undoing holds the card in its previous column.

### FR-22 My bids

A bid has the opportunity, the stage, the amount, the time, the deposit, the payment method, and a status: planned, placed, outbid, won, lost, or withdrawn. Each bid keeps a snapshot of the scenario and the group ceiling at the time it was recorded. A planned bid above the ceiling raises an alert. Recording a placed bid first shows a confirmation with the amount, the scenario profit, and the pocket bid limit, and the record can be undone right after. Knockdown never sends a bid.

- Each member sees a group bid with their own share and the bidder's name.

### FR-23 Activity feed

The "What changed" feed lists everything Knockdown did without being asked, imports, versions, cards moved, tasks opened, and recalculations, each with time and reason (D-07). It also lists what members recorded, such as votes, bids, and new values (FR-06).

- The daily job writes one entry per card it moved and one summary entry per run.
- Each import entry shows how many lots were new, changed, left the list, or fell outside the saved search, and each daily run shows the lots checked, the cards moved, and the critical tasks still open. Tasks are derived from the data, so the feed counts them instead of listing each one (D-39).

### FR-24 Sign-in and membership

People sign in through Cloudflare Access with Google or a one-time code by e-mail (D-50). The Worker verifies the Access token on every request (D-51), checks the e-mail against the access list (D-110), and creates a person on the first visit (D-52). The people who manage the access add and remove e-mails on the Acesso ao sistema screen. A person sees only the opportunities of their groups and the shared import inbox.

- A request without a valid token gets status 401 and no data.
- A signed-in person outside the access list gets status 403 and no data, and the page says how to ask for access.
- A person outside a group gets status 404 for that group's opportunity.

### FR-25 Themes

Light and dark themes follow the device on the first visit and keep a manual choice (D-63). Both keep a contrast of at least 4.5 to 1 for text, and of at least 3 to 1 for the focus ring and the border of form fields. A test checks every style rule that sets both a text color and a background, in both themes, at 4.5 to 1 for text and 3 to 1 for icons, and the text of the toasts on their tone backgrounds. Both show states by shape as well as color.

### FR-26 Responsive layout

Every screen works from 360 pixels wide without horizontal scrolling of the page. On small screens, up to 45rem wide, tables become lists and a menu button opens the navigation (D-62). The navigation starts with a Groups menu that lists the groups of the person, marks the current one, and links to the members and assumptions of the current group and to every group, followed by the lots, the funnel, the bids, and the import of the current group. It marks the link of the screen on show.

### FR-27 Audit trail

Every change records who made it and when. Evidence and decisions are never deleted while their opportunity exists.

### FR-28 Dossier

Each opportunity has a printable dossier page with the lot, sale type, evidence, differences, assumptions, formulas, results, open tasks, professional reviews needed, the author, and the generation time. The cost sheet also downloads as a CSV file.

- The dossier of the reference example states that the R$ 33,574.11 is still to itemize.

### FR-34 Reading of the property record and the notice

A member records what the property record and the notice say (D-68):

- What goes to auction: full ownership, the rights of a debtor or buyer, an ideal fraction, or bare ownership
- The balance of the contract when rights go to auction
- The kind of notice by who pays the debts the bid does not cover
- The count of attachments
- The other entries: adverse possession, fiduciary lien, inalienability, mortgage, a parking space with its own record, a recorded lease, settlement in kind, unavailability, or usufruct
- Whether the mortgage creditor was notified
- The date of the appraisal report
- The source

A member may paste the text of the record, and the browser marks the entries it finds and counts the attachments that were not canceled, as a suggestion to check before saving.

Each finding becomes an alert. Rights, an ideal fraction, bare ownership, a mortgage without a confirmed notice to its creditor, and adverse possession block the verdict: a lot that would be worthwhile or below the target shows "risk to weigh" instead and moves no card. The balance of a contract enters the costs.

In a judicial sale, an appraisal older than a year and a bid under half of the appraisal raise a warning. The reading sums its alerts in one risk level, checks the notices to the debtor in an extrajudicial sale, and warns about a foreiro property (D-75). The alerts repeat the rules the course teaches and are not legal advice.

### FR-35 Steps after winning and auctions at the same time

Once a bid is won, the lot page lists the steps that follow, with a date where the course gives one: pay the bid and the commission by the next day (no commission in a direct sale), wait 10 business days for the challenge of a judicial sale, request the title or sign the deed, pay the ITBI, and register. A recorded lease adds the choice to end it within 90 days of the registration, and a home that is not vacant adds the eviction.

The business days skip weekends but not holidays. The page also lists the documents a resale buyer asks for: the updated property record without liens, the IPTU clearance, the condominium clearance, the sellers' documents, and the court certificates. The deadlines repeat what the course teaches and ask the member to check the notice.

When another active lot of the group has an auction stage on the same day at the same time as the next stage of this lot, the lot page names it with a link, so the group does not plan two bids it cannot follow at once.

### FR-36 Comparable listings

A member records listings near the lot with their link, asking price, area, date of the check, and reach (same building, same street, or same neighborhood). The lot shows the count of listings, the median price per square meter and its range, warns when there are fewer than three, and suggests a sale price of the median times the area of the lot less 10% of negotiation (D-76).

The member can save that price as the sale price of the scenario, as a hypothesis whose source names the count of listings. Adding or removing a listing enters the feed.

### FR-29 Group assumptions

The group records its assumptions once: the target return on total cost, the share of the appraisal value used as the estimated sale price, the months to the sale, and a value for each line of the cost template (D-28), including the legal advisor, the documents, and the eviction (D-74). Each assumption may be empty, and an empty one uses the system default (D-67), shown in the field.

Every lot uses them for each input nobody recorded, as a hypothesis with the source "group assumptions" or "system default". A value a member recorded on the lot always wins. Until the group saves its own target, the list and the verdict say that the verdicts use the defaults, and the verdict moves no card.

- With a share of 100.00% and an appraisal value of R$ 130,930.00, a new lot shows an estimated sale price of R$ 130,930.00 as a hypothesis.
- With a price of R$ 2,500.00 per square meter for Aracaju, SE, a lot of 44.25 square meters there gets R$ 110,625.00, the lower of that and the share of the appraisal value.
- A price may name a neighborhood. With R$ 2,000.00 per square meter for Jabotiana, the same lot in Jabotiana gets R$ 88,500.00. A lot in a neighborhood without a price uses the price of its city.
- With a renovation of R$ 300.00 per square meter, the same lot gets a renovation of R$ 13,275.00. A lot without an area keeps the fixed renovation.
- A plot of land, a rural property, or a parking space gets no price per square meter of the city and no renovation per square meter, because those prices describe built urban homes and shops (D-80). A parking space keeps the fixed renovation of the group.
- A negative assumption, or a city price without a two-letter state, is refused.
- Changing an assumption changes every lot that still relies on it, without touching the values members recorded.

### FR-30 Verdict

Each lot shows a verdict against the group's rule (D-29): worthwhile, below the target, a loss, or incomplete with the missing input named. The verdict is judged at the cheapest minimum price among the auction stages still to come, or at the price of the lot when no stage is recorded. When there is more than one stage, the lot page lists the verdict of each. The verdict also shows the return, the target, and the largest bid that still reaches the target.

It says it is a calculation on hypotheses, not a recommendation. The lot list shows the verdict on every row and lists worthwhile lots first and losses last. A lot that reaches the target but loses money in the pessimistic case is a risk to weigh (D-73). When only a later stage is worthwhile, the lot names that stage and its date and shows how far the minimum bid of the next stage sits above the largest bid for the target (D-72).

Lots with the same verdict are listed with those that pay at the next stage first, then by the nearest open auction stage, and lots without a recorded stage come last. A member can instead sort the list by the nearest auction, the highest return, the largest discount, the lowest price, or the newest lot, and the order stays in the address with the filters. Funnel cards show the verdict too.

The lot list filters by any mix of verdicts, funnel columns, property kinds, and sale types, chosen in dropdowns that name the choices, by a state and by any mix of cities and neighborhoods, by a range of price and of area on two-handle sliders, by a minimum discount on a slider, by a minimum count of bedrooms and of bathrooms, by an auction within a number of days, and, once apartments are chosen, by ground floor and by elevator.

The price is the cheapest minimum bid still to come, or the price of the lot. A lot that lacks the filtered information is left out unless the member keeps the lots without it. The filters stay in the address.

Once a state and a city are chosen, the neighborhood field of a new lot suggests the neighborhoods the group already knows in that city, from its lots and its prices per square meter (D-81). Each neighborhood appears once, in the spelling its lots use most, ignoring case and accents, and a member may still type one that is not suggested.

The place filters of the list offer only the places of the group's lots. The states come first, then the cities of the chosen state, or of every state when none is chosen, and then the neighborhoods of the chosen cities. Changing the state clears the cities and the neighborhoods, and changing the cities drops the neighborhoods they no longer hold.

Each place appears once, in the spelling its lots use most, and a place in the address takes that spelling. A lot matches when its city is one of the chosen cities and its neighborhood one of the chosen neighborhoods, ignoring case and accents but never matching part of a name.

A member can select up to 50 lots at a time on the list and move them all to one funnel column, or archive them (D-82). Choosing more and pressing an action shows a toast that names the limit, and nothing is sent. Lots already in that column are kept, and a move back to an earlier column or to discarded needs a reason for all of them, as a single move does.

Archived lots leave the list and the funnel and stop moving by themselves, but nothing of them is deleted. The status filter of the list shows the active lots, the archived ones, or both, each archived lot with who archived it and when, and restoring lots from the selection returns each one to the column it had.

With nothing chosen, Mover and Arquivar stay in the bar but are blocked, with a tooltip that asks to choose a lot. With only active lots chosen, the bar offers Mover and Arquivar. With only archived lots, it offers Desarquivar. A choice that mixes both keeps Mover and Arquivar blocked, with a tooltip that says the choice mixes them.

An archived lot cannot be moved until it is restored, and its page says since when it is archived and offers to restore it. Archiving and restoring enter the feed. Each row of the table and each card also has a menu of dots, at the right edge and as narrow as its options, whose options carry an icon: move the lot to another column, and archive it, or restore it when it is archived.

Archiving asks for confirmation, with the operation as the title and the question below it, and the list shows its skeleton while it loads again. Mover, from the selection bar, the menu of a lot, or the lot page, opens a dialog named after the operation, which lists the lots and asks for the stage and the reason. The reason is required when the lots go back a stage or are discarded, and the dialog shows that problem instead of closing.

A test screen shows the same list with a new look, for the group to compare before choosing one. Each lot is a card with the photo, status tags for the next auction and the sale type, the facts with icons, and a verdict box with the return, the target, the estimated sale, the minimum bid, and the triage votes.

The filters sit in a column, in groups that fold, and become a drawer on small screens. The active filters show as tags that each remove one filter. The cards switch between a list and a grid. Both screens keep the filters when the member moves between them.

The CAIXA list gives a plot only its land area, which becomes its total area. It gives the bathrooms only when it counts them, and the floor of an apartment comes from the unit number in the address: a unit of three or more digits starts with its floor, and a unit that starts with zero or an address that says ground floor means the ground floor.

The list never says whether a building has an elevator. A member records bathrooms, floor, and elevator on the lot with their evidence, and a later list keeps what a member confirmed.

A lot from the CAIXA list shows the photo that CAIXA publishes for it, on the list and on the lot page. The browser loads it straight from CAIXA, and a photo that fails to load disappears. The lot page links its address to a map search.

- With a target of 20.00%, the reference example is worthwhile, and the largest bid for the target is R$ 78,930.57.
- With a target of 25.00%, the reference example is below the target, and the largest bid for the target is R$ 74,430.21.
- A lot that loses money at its minimum price is a loss even when the group has no target.
- While the triage is open, a card whose verdict is a loss is discarded, and a card whose verdict is worthwhile moves to "In analysis", each with the reason in the feed. The feed can undo either move, and the undo holds the card (D-09).
- A card the verdict discarded comes back to triage when a new price or new assumptions make it stop losing money, unless the triage votes rejected it.
- The funnel settles the triage columns right after an import and after the assumptions change, and again in the daily job.

### FR-33 District comparison

The verdict panel shows the CAIXA appraisal per square meter of the lot and the median of the lots of the same kind in the same neighborhood, city, and state, with the difference in percent. The comparison appears once the neighborhood has enough such lots, and the panel warns when the lot is at least 25.00% above the median, because a sale price estimated from the appraisal may be too high.

- Lots appraised at R$ 2,000.00, R$ 2,500.00, R$ 3,000.00, and R$ 4,000.00 per square meter give a median of R$ 2,750.00, and the last one shows +45.45% with the warning.
- A lot without an appraisal, an area, or a neighborhood shows no comparison.

### FR-31 Daily summary

The lot list opens with a summary: the lots that are worthwhile with their return and largest bid for the target, the count of lots below the target, and the auction stages of the next seven days that are not a loss. The daily job logs how many lots are worthwhile. When the owner connects an e-mail binding (D-66), it sends the same summary to every member on a day with a worthwhile lot or an auction coming.

- A day with no worthwhile lot and no auction coming sends nothing.
- A member whose address the binding refuses is skipped, and the feed counts the e-mails sent.

### FR-32 CAIXA list check

Every day, the daily job requests the CAIXA list of each state in the saved search once, reads only its first bytes, and logs whether the list header came back (D-05). It never retries another way, and it imports nothing.

- A refusal, a page that is not the list, or a network failure is logged with its status, and the upload stays the way to bring lots in.

## 6. Later requirements

| Id    | Requirement                                                                         | Waits for                                    |
| ----- | ----------------------------------------------------------------------------------- | -------------------------------------------- |
| LR-01 | Contribution ledger: each payment becomes a contribution per member with a due date | v1 in use                                    |
| LR-02 | Blind ceilings: each member marks a ceiling, revealed when all marked               | v1 in use                                    |
| LR-03 | Auction clock: a backward plan from the auction date with alerts when time runs out | v1 in use                                    |
| LR-04 | Pre-mortem: the group lists failure causes and Knockdown computes their impact      | v1 in use                                    |
| LR-05 | Shadow bids and the competition gauge from published auction results                | A source of published results                |
| LR-06 | Document uploads stored in R2 with retention rules                                  | A retention policy and R2 billing            |
| LR-07 | PDF reading of the auction notice with page references                              | Document uploads                             |
| LR-08 | IPTU connector for Aracaju                                                          | A lawful basis defined by the group's lawyer |
| LR-09 | MSB listings as a secondary source                                                  | A review of the MSB terms of use             |
| LR-10 | E-mail of the whole activity feed, beyond the daily summary of FR-31                | A request from the group                     |

## 7. Calculation rules

All amounts are integer cents and all rates are integer basis points (D-20). A percentage of an amount rounds half up to the cent. A ratio shown as a percentage rounds half up to two decimals.

### 7.1 Cost lines

| Kind               | Amount for a bid B and sale price S                |
| ------------------ | -------------------------------------------------- |
| Fixed              | the typed amount                                   |
| Percentage of bid  | rate times B                                       |
| Percentage of sale | rate times S                                       |
| Monthly            | the typed amount times the months to the sale      |
| Aggregate          | the typed amount, marked to itemize                |
| Income tax         | rate times the taxable gain, or zero when negative |

### 7.2 Results

```text
cost before tax = sum of every line except income tax
profit before tax = S - B - cost before tax
taxable gain = profit before tax + carrying costs
income tax = rate x max(0, taxable gain)
total cost = B + cost before tax + income tax
profit = S - total cost
return on total cost = profit / total cost
return on bid = profit / B
```

### 7.3 Ceiling and break-even points

```text
return ceiling = largest B with profit(B) >= target profit
sale drop = (S - smallest sale with profit >= 0) / S
cost rise = largest extra cost with profit >= 0, divided by the costs other than the bid
bid limit = return ceiling with a target of zero
```

### 7.4 Group

```text
share of member i = weight i / sum of weights
split of an amount = largest remainder split by weight, in cents
cash before sale for member i = split of B + split of each line paid before the sale
shortfall of member i = max(0, cash before sale - maximum contribution)
pocket ceiling = smallest of maximum contribution i x sum of weights / weight i
pocket bid limit = largest B whose cash before sale fits every maximum contribution
group bid ceiling = min(return ceiling, pocket bid limit)
```

Ties in the largest remainder go to the member who joined first.

### 7.5 Reference example

A 44.25 square meter apartment in Aracaju, SE, reported by the group. The bid is R$ 78,556.78. The sale price is R$ 135,000.00 after 12 months. The costs including income tax are one aggregate line of R$ 33,574.11, paid before the sale. These are hypotheses, not verified market data.

| Metric               | Formula                 | Result        |
| -------------------- | ----------------------- | ------------- |
| Costs beyond the bid | 112,130.89 - 78,556.78  | R$ 33,574.11  |
| Total cost           | 78,556.78 + 33,574.11   | R$ 112,130.89 |
| Profit               | 135,000.00 - 112,130.89 | R$ 22,869.11  |
| Return on total cost | 22,869.11 / 112,130.89  | 20.40%        |
| Return on bid        | 22,869.11 / 78,556.78   | 29.11%        |
| Sale drop            | 22,869.11 / 135,000.00  | 16.94%        |
| Cost rise            | 22,869.11 / 33,574.11   | 68.12%        |
| Bid limit            | 78,556.78 + 22,869.11   | R$ 101,425.89 |

### 7.6 Group example

The reference example with equal shares and maximum contributions of R$ 40,000.00, R$ 30,000.00, and R$ 50,000.00.

| Metric                       | Formula                                        | Result                                |
| ---------------------------- | ---------------------------------------------- | ------------------------------------- |
| Bid share, member 1          | 78,556.78 / 3 with the remainder cent          | R$ 26,185.60                          |
| Bid share, members 2 and 3   | 78,556.78 / 3                                  | R$ 26,185.59                          |
| Cost share, each member      | 33,574.11 / 3                                  | R$ 11,191.37                          |
| Cash before sale, member 2   | 26,185.59 + 11,191.37                          | R$ 37,376.96                          |
| Pocket ceiling, equal shares | smallest of 40,000 x 3, 30,000 x 3, 50,000 x 3 | R$ 90,000.00                          |
| Shortfall, member 2          | 37,376.96 - 30,000.00                          | R$ 7,376.96                           |
| Pocket bid limit             | 90,000.00 - 33,574.11                          | R$ 56,425.89                          |
| Pocket ceiling, proportional | 40,000 + 30,000 + 50,000                       | R$ 120,000.00                         |
| Profit share                 | 22,869.11 / 3 with the remainder cents         | R$ 7,623.04, R$ 7,623.04, R$ 7,623.03 |
| Group bid ceiling            | min(101,425.89, 56,425.89)                     | R$ 56,425.89, the pocket binds        |

With a fourth member whose maximum contribution is R$ 35,000.00, in equal shares, the pocket ceiling rises to R$ 120,000.00 and the profit shares are R$ 5,717.28 for every member but the last, and R$ 5,717.27 for the last.

### 7.7 Verdict

```text
B0 = the cheapest minimum price among the upcoming auction stages, or else the price of the lot,
     or else the planned bid
loss when profit(B0) < 0
worthwhile when return on total cost(B0) >= target return
below the target when return on total cost(B0) < target return
incomplete when an input, the price, or the target is missing
largest bid for the target = largest B with return on total cost(B) >= target return
```

The return is compared after rounding half up to two decimals, as it is shown. The bid is found by bisection over cents, like the return ceiling (D-22).

## 8. Non-functional requirements

- Traceability: no number appears without a source, a report, or a named hypothesis.
- Integrity: evidence and decisions are append-only.
- Security: TLS in transit, D1 encryption at rest, Access on every request, least access per group, and an audit trail.
- Reliability: a failed import shows the failure and never fills data in.
- Freshness: every value shows its age, and auction dates ask for a fresh check in the week of the auction.
- Explainability: every result shows its formula, unit, rounding, and inputs.
- Interoperability: the cost sheet exports as CSV, and the dossier prints to PDF from the browser.
- Accessibility: full keyboard use, visible focus, readable contrast, and labels that do not rely on color.
- Performance: the API answers each screen in under 300 milliseconds of Worker time for a group with 500 lots.
- Money: integer cents, largest remainder splits, and parts that always add up to the total.
- Motion: no animation longer than half a second, and none with reduced motion on. Buttons and navigation links answer a press at once, and a vote shows the chosen option before the server answers.

## 9. Data

| Entity           | Holds                                                                            |
| ---------------- | -------------------------------------------------------------------------------- |
| Person           | E-mail from Access, display name, first visit                                    |
| Group            | Name, share mode, purchase structure, exit rule, decision rules, assumptions     |
| Membership       | Person, group, weight, maximum contribution, role, join order                    |
| Opportunity      | Lot fields, source, funnel column, group                                         |
| Value version    | Field, value, evidence class, source, author, time                               |
| Saved search     | Filters                                                                          |
| Import           | File name, state, time, counts of created, changed, unchanged, and rejected rows |
| Scenario         | Sale price, months, target profit, planned bid                                   |
| Cost line        | Group, label, kind, amount or rate, timing, evidence                             |
| Task             | Opportunity, reason, needed evidence, criticality, status                        |
| Checklist answer | Opportunity, item, answer, evidence                                              |
| Vote             | Subject, person, choice, rule, time                                              |
| Bid              | Opportunity, stage, amount, status, deposit, scenario snapshot, time             |
| Activity         | Kind, opportunity, reason, time                                                  |

## 10. Screens

1. Opportunities: the list with verdicts, mini rulers, the menu of each lot, filters, and the daily summary.
2. Funnel: the columns with entry rules.
3. Lot: the large ruler with the hammer, the verdict, the cost sheet, break-even points, sensitivity, evidence, tasks, and the group summary.
4. Group: members, assumptions, shares, contributions, pocket ceiling, rules, and votes.
5. My bids.
6. Import: upload, result counts, and rejected rows.
7. Dossier: the printable summary.

All screens follow the sober direction with the deal ruler as the only expressive element (D-60).

## 11. Pilot metrics

- Lots triaged per week, and the share triaged within two days of import.
- Time from import to a group decision.
- Share of scenario inputs that are confirmed at decision time.
- Bids recorded above the group ceiling, which should be zero.

## 12. Risks

| Risk                                               | Mitigation                                                     |
| -------------------------------------------------- | -------------------------------------------------------------- |
| The CAIXA list format changes                      | The importer validates the header and rejects unknown formats  |
| A member reads a hypothesis as a fact              | Evidence classes on every number and "not calculated" for gaps |
| The group mistakes a ceiling for a recommendation  | Labels on every ceiling and break-even point                   |
| The group mistakes a verdict for advice            | The verdict names the group rule and says it is a calculation  |
| Access is misconfigured and the Worker is exposed  | The Worker verifies the token itself and fails closed          |
| A legal or tax assumption is wrong                 | Professional reviews recorded per assumption, tasks until then |
| A share of a deal reaches people outside the group | No public pages and invitation by members only                 |

## 13. Professional limits

Knockdown organizes evidence and scenarios. It does not confirm the legal validity of an auction notice, a property record, a lien, a court case, a debt obligation, a right of possession, a financing condition, a renovation cost, a market value, or a tax. Laws and court decisions change, and their reading depends on the case.

A group purchase depends on a structure defined by a lawyer, because joint ownership on the property record, a company, and a contract between partners have different effects on registration, sale, and tax. Offering shares of a deal to the public can be a collective investment offer regulated by CVM, so Knockdown only accepts invited members.
