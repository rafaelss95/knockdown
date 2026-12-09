## What changed

One or two sentences. The title should be a Conventional Commit.

## Checks

- [ ] `npm run lint`
- [ ] `npm run format:check`
- [ ] `npm run typecheck`
- [ ] `npm run test`
- [ ] `npm run check:sorted`
- [ ] `npm run check:source`
- [ ] `npm run check:dead-code`

## Notes

- The application is one Cloudflare Worker with a D1 database.
- A merge to main deploys the Worker through `.github/workflows/deploy.yml`.
