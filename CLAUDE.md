# CLAUDE.md — Pypr operating guide

Read this first in every session. Statuses are honest: "Implemented" means it exists and was verified; "Proposed" means not built.

## Ecosystem
Pypr = parent brand, https://pypr.work. Independent products, each its own Git repo, no coupling:
- PyprApply — apply.pypr.work — careers. Repo `~/workspace/apply` (remote `kapilkumar-github/pypr`; dirs `web/ backend/ extension/`).
- PyprBoard — board.pypr.work — dashboards. Repo `~/workspace/supaboard` (Next.js, deploys to Vercel).
- PyprFlow — flow.pypr.work — AI video. No repo yet. Status: beta.
Other dirs in `~/workspace` (fablo, cove, keycard, cmd, org) are NOT confirmed Pypr products. Do not touch or register them without asking.

## Environments
- DEV: this Linux server (Ubuntu 24.04, 4 CPU, 7.5 GB). Development and admin control plane only. Never serve production from it.
- PROD: Vercel for frontends, GCP for backends. Prod must survive the dev server being offline.
- Server already runs unrelated Docker containers (pypr-go-api, pypr-dev-db :5440, bighead-platform-db :5439, ai-gateway :4000, pgadmin). Do not stop, remove, or reuse their ports.

## Layout (root `~/workspace/pypr`)
`website/` (same repo, Vercel root dir `website`) · `config/products.yaml` registry · `docs/` · `cli/` and `infrastructure/` created only when work starts (no empty placeholders).

## Commands (Implemented)
Website, from `website/`: `pnpm dev`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`. Toolchain: Node 24, pnpm 12.
Not installed: gcloud, terraform, gh, vercel CLI. The `pypr` CLI does not exist yet.

## Website rules
Next.js: this version differs from older ones. Read `website/node_modules/next/dist/docs/` before using unfamiliar APIs. `cacheComponents` is on, so no `new Date()` or other non-deterministic values in prerendered components. Static only: no DB, backend, auth, CMS, API routes. Server Components by default. Product data lives in `src/lib/products.ts`. Design rules: `website/DESIGN_SYSTEM.md`. Verify with lint + tsc + build before claiming done.

## Security
No secrets in Git; provide `.env.example`. No long-lived GCP JSON keys: user login for admin, impersonated service accounts / Workload Identity Federation for CI. Secrets in Secret Manager. Never expose cloud credentials to frontends.

## User data isolation (all products, hard rule)
A user must never see or change another user's data. Everything stored for a user carries its owner, and the server filters every read, write, list, count, search, file download, background job, notification and cost line by the signed-in user, taken from the verified session. Ids that come from the client (URL, header, body) are looked up only inside that user's own data; anything else answers 404. Cross-user views exist only behind a separate, authenticated admin path. A new table, file store, cache or queue needs an owner before it ships. Test every such change with two accounts. How each product does it: Motion `app/src/lib/tenant.ts` (studios), Apply backend owner checks (`owns`, `ownsWorkspace`, `ownedSession`, `lockJob`, queries with `user_id`), Board keeps data per user in the browser until it has a backend.

## Approval required before
Deleting cloud resources, terraform destroy, deleting databases, changing prod IAM, any prod deploy, irreversible migrations, creating paid resources (state purpose, monthly cost, cheaper alternative, removal ease first; recommend a billing budget first), moving or renaming existing projects.

## Product onboarding
1. Own repo, `.env.example`, own service account/secrets/names (`pypr-<product>-<service>`).
2. Add entry to `config/products.yaml` and `website/src/lib/products.ts`.
3. Frontend → Vercel via Git. Backend → Cloud Run unless workload justifies otherwise. No GKE/Kafka without justification.

## Keeping docs honest
Update docs when implementation changes. Do not describe planned commands as working.
