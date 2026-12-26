# Lint exceptions

`.oxlintrc.json` extends the configuration of the toolkit, and [the toolkit lists its own exceptions](https://github.com/rafaelss95/toolkit/blob/main/docs/lint-exceptions.md). This table lists only the rules this repository turns off on top of it, each inside an `overrides` entry that names its files.

Every rule set to `off` has a row in this table, and every row names a rule that is `off`. Remove the row in the same change that turns the rule back on.

<!-- sort:lint-exceptions -->

| Rule         | Reason                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `no-console` | Cloudflare keeps what a Worker writes to the console as its log, so `source/adapters/failure-log.ts` writes there and every other file calls it. |

<!-- /sort:lint-exceptions -->

`.stylelintrc.json` extends the configuration of the toolkit too. It turns nothing off, and it adds `selector-max-type`, so element selectors stay in `styles/base.css` and `styles/reset.css`.
