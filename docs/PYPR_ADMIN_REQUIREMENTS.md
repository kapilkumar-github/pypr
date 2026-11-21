# Pypr Admin (admin.pypr.work): requirements and design

Status key: **Built** (exists and was verified on the dev server) · **Designed** (specified here, not built) · **Deferred** (later phase).
Version 1.0, 2026-11-21. Owner: Kapil. Phase 1 scope is marked in section 17.

## 1. What this is

One internal control plane for every Pypr product. An administrator signs in once, sees the portfolio, opens a product's
workspace, and switches products from the header without signing in again. Products are added by registering them, not by
changing the shell.

## 2. What exists today (inspected 2026-11-21)

| Piece | Where | Facts that shape the design |
|---|---|---|
| Platform repo | `~/workspace/pypr` (`pyprwork/pypr`) | `website/` (Next.js 16.4.6, Tailwind 4, pnpm 12, static), `config/products.yaml`, `docs/`. Not a monorepo with `apps/` and `packages/`. |
| PyprApply | `~/workspace/apply` (own repo) | `web/`, Go `backend/` (container `pypr-go-api`), own schema in the dev Postgres `pypr-dev-db` (:5440). |
| PyprBoard | `~/workspace/supaboard` (own repo) | Next.js on Vercel. |
| PyprMotion | `~/workspace/motion` (`pyprwork/motion`) | Next.js 16 app + worker. JSON store on dev (`data/db.json`), Postgres schema `videodrop` in prod. Cost ledger `data/costs.jsonl` / `cost_entries`: one row per model call or timed step with provider, model, served model, request id, tokens, attempt, outcome, latency, `usd` (float) and `usdIsEstimate`. Single studio: no customers, billing or subscriptions yet; credits are display only. |
| Rules | `pypr/CLAUDE.md`, memory | Products are independent repos with no coupling. One shared Postgres per environment, **one schema per app, no cross-schema queries**. DEV is this server; PROD is Vercel + GCP. Approval needed before any prod deploy. |

Consequences:
1. The admin is a new app in the platform repo: `pypr/admin/` beside `website/` (the requested `apps/admin`, adapted).
   Shared code lives in `admin/src/lib/<area>/` folders named after the requested packages (`admin-core`, `app-registry`, `auth`,
   `cost-tracking`, `analytics`, `ui`). They become workspace packages when a second consumer appears; not before.
2. The admin never reads a product's schema. Each product exposes a small, read-mostly **Admin API** (section 8) over HTTPS
   with a per-product service token. The admin keeps its own data in its own schema, `pypr_admin`.
3. Real numbers exist only for PyprMotion (usage and cost). Apply and Board have no Admin API yet, so their workspaces show
   "Not connected" states. Revenue, subscriptions and customers do not exist in any product yet, so those figures show
   "Not available", never a number.

## 3. Architecture

```
admin.pypr.work (pypr/admin, Next.js 16, server-rendered)
 ├─ shell: header (app switcher, environment badge, search, account), global nav, product nav from the registry
 ├─ registry: src/registry/applications.tsx  (one entry per product)
 ├─ auth: admin users, server-side sessions, lockout, MFA-ready      ─┐
 ├─ rbac: roles → permissions, product scopes, can()/require()       │  schema pypr_admin
 ├─ audit: append-only audit_events (DB trigger blocks update/delete)│  (shared Postgres,
 ├─ cost-tracking: pricing registry, cost_events ledger, rollups     │   own schema)
 ├─ credits: credit_ledger (append-only), separate from costs       ─┘
 └─ adapters: one HTTP client per product Admin API (token per product and environment)
        │
        ├── PyprMotion  /api/admin/v1/*   (Built)
        ├── PyprApply   (Designed: same contract)
        └── PyprBoard   (Designed: same contract)
```

Data flow for costs: a sync job pulls new usage events from each product's Admin API (`cost-events?after=<cursor>`), converts
money to integer micro-units, prices them with the pricing version in force at the time of use, and appends them to
`pypr_admin.cost_events` (idempotent on product + environment + source id). Reports read the ledger and a daily rollup view, so
no page recomputes the whole history. Live product state (video status, series) is read from the Admin API at request time.

## 4. Application registry (Built)

```ts
type AdminApplication = {
  id: "pyprapply" | "pyprboard" | "pyprmotion" | string;
  name: string; description: string;
  icon: ComponentType<{ className?: string }>;
  accent: "apply" | "board" | "motion" | string;    // CSS token, used for context and status only
  status: "active" | "beta" | "maintenance";
  route: string;                                      // /apps/<id>
  permissions: Permission[];                          // needed to open it (plus a product scope that includes it)
  navigation: AdminNavigationItem[];                  // { id, label, href (relative), permission?, available }
  dashboardComponent: ComponentType<{ ctx: AppContext }>;
  sections?: Record<string, ComponentType<{ ctx: AppContext; params: string[]; search: SearchParams }>>;
  adapter?: { urlEnv: string; tokenEnv: string };     // Admin API connection; absent = not connected
  featureFlags?: string[];
};
```

A new product needs: an entry in `applications.tsx`, its navigation, its dashboard and section components, its permissions,
and (for live data) an Admin API in its own repo plus two environment variables. The shell, switcher, nav, RBAC and ledger
need no change. A section without a component renders the shared "Not built yet" state, so navigation can be declared first.

## 5. Routes (Built unless marked)

```
/signin                         admin sign-in (no registration)
/                               portfolio overview
/apps                           all applications (cards)
/apps/<app>                     product overview (registry dashboardComponent)
/apps/<app>/<section>[/...]     product section (registry sections; others: "Not built yet")
/apps/pyprmotion/videos         videos (live from Motion, filters in the URL)
/apps/pyprmotion/videos/<id>    one video: cost waterfall, model pipeline, provider requests
/apps/pyprmotion/generation-jobs  jobs by status (live)
/apps/pyprmotion/costs          cost intelligence (ledger: by operation, provider, model, day)
/apps/pyprmotion/models         model usage (calls, success rate, latency, retries, cost)
/apps/pyprmotion/providers      providers (ledger)
/costs                          portfolio costs across products
/costs/pricing                  pricing registry (versioned)
/administrators                 admins and roles (admins.manage)
/audit                          audit log (audit.view)
/users /organizations /subscriptions /revenue /support /system-health /alerts /settings
                                global sections: honest "not connected" states in Phase 1
```

Filters live in the query string (`?range=30d&status=failed&provider=openrouter&page=2`).

## 6. Global experience

**Sign-in (Built).** Email + password for provisioned admins only (`admin/scripts/create-admin.mjs`; no sign-up route).
scrypt hashes. Server-side sessions (`admin_sessions`, token stored as SHA-256): 8 h absolute, 60 min idle, revoked on
deactivation, role change or password reset. Cookie `pypr_admin_session`: httpOnly, SameSite=Strict, Secure outside dev.
Lockout: 5 failed attempts per email in 15 min locks that email for 15 min; 30 per IP in 15 min blocks the IP. Every success,
failure and lockout is audited. MFA-ready: `admin_users.mfa` (method, secret ref, enabled) and a second step in the sign-in
flow are designed; TOTP itself is Deferred. Admin identities are separate from every product's customer accounts: no product
login can reach the admin, and admin sessions are not valid in products.

**Portfolio overview (Built).** Cost today and this month (ledger), failed jobs (sum of products' Admin API), product health,
recent admin activity, and one card per registered product: name, icon, status, users, active users, paid customers,
revenue, internal cost, gross margin, recent growth, warnings, "Open application". Each figure has three states: a value,
"Not available" (the product does not have that concept yet, e.g. revenue) or "Not connected" (no Admin API), plus loading
and error states. Revenue, MRR, subscriptions, gross profit and margin show "Not available" until a billing source exists.

**Switcher (Built).** In the header on every page: current product (or "All products"), keyboard operable (Arrow keys, Enter,
Escape, `⌘K`/`Ctrl K` opens search, `G` then `P` opens the switcher), lists only products the admin may open, shows status
subtly (dot + text), remembers the last section per product (cookie `pypr_admin_last`, read on the server so the link is right
on first paint), collapses to an icon button on small screens.

**Global navigation (Built).** Overview, Applications, Users, Organizations, Subscriptions, Revenue, Costs, Support, System
Health, Alerts, Administrators, Audit Log, Settings. Items the admin lacks permission for are hidden and their routes refuse.
Inside a product, the product navigation replaces the global list, with "All products" at the top. Labels distinguish
**Global** (Pypr-wide) from **Product** data.

**Search (Built, limited).** Products, admins (admins.manage), Motion videos and series by id or title. Users,
organizations, subscriptions, invoices and provider requests are Deferred (no source yet).

**Environments (Built).** `PYPR_ADMIN_ENV` = development | qa | staging | production. The header shows it; production gets a
red top rule and high-risk actions must be confirmed by typing the product id. Every cost and credit row carries its
environment, and every query filters on the current one, so test usage never reaches production totals. One admin deployment
serves one environment.

## 7. Shared entities (Designed; Phase 2)

Global identity vs product membership:

| Entity | Scope | Notes |
|---|---|---|
| `person` | global | One human across products (email verified). Created by product sign-ups via the Admin API sync. |
| `organization` | global | Optional; a person can belong to several. |
| `product_membership` | product | person × product: status (active, suspended), joined, last active. Suspending here does not touch other products. |
| `plan`, `subscription`, `entitlement` | product | Different plan per product; entitlements are the features/limits a subscription grants. |
| `credit_wallet` | product | Balance per person or org per product = sum of `credit_ledger`. |
| `usage_event`, `cost_event` | product | Usage = what the customer consumed (credits); cost = what Pypr paid. |
| `invoice` | global | From the billing provider (Deferred). |
| `admin_user`, `admin_role`, `admin_permission`, `audit_event` | admin | Built. Never mixed with customer identity. |

Phase 1 builds only the admin entities and the two ledgers, because no product has customers or billing yet; creating empty
customer tables now would be scaffolding with no writer.

## 8. Product Admin API contract (Motion Built; Apply, Board Designed)

Served by each product at `/api/admin/v1`. `Authorization: Bearer <token>`; the product stores only the SHA-256 of the token
(`PYPR_ADMIN_TOKEN_SHA256`), compares in constant time, and refuses everything else. Read-only except explicitly listed
actions. No raw prompts, secrets, tokens or unnecessary personal data in any response.

| Method & path | Returns |
|---|---|
| `GET /summary` | `{ product, environment, generatedAt, users:{total,active30d}|null, counts:{...product specific}, jobs:{queued,running,review,failed}, warnings:[...] }` |
| `GET /cost-events?after=<cursor>&limit=<n≤1000>` | `{ events:[CostEventDTO], next:<cursor>|null }` in append order |
| `GET /videos?q&status&format&series&page&size` (Motion) | paged list |
| `GET /videos/<id>` (Motion) | detail: series, status, history, scenes (id, heading), publish state |
| `GET /series` (Motion) | list with counts |
| `GET /jobs?status` (Motion) | in-flight and failed steps |
| `POST /videos/<id>/retry` (Motion) | retries a failed step; body `{reason}`; the admin audits it |

`CostEventDTO`: `sourceId` (stable hash), `occurredAt`, `environment`, `userRef`, `orgRef`, `seriesRef`, `videoRef`,
`videoVersion`, `sceneRef`, `jobRef`, `operation`, `provider`, `model`, `modelVersion`, `requestId`, `attempt`, `status`,
`failureReason`, `inputUnits`, `outputUnits`, `cachedUnits`, `images`, `audioSeconds`, `videoSeconds`, `renderSeconds`,
`storageBytes`, `latencyMs`, `reportedCost` (decimal string), `reportedIsEstimate`, `currency`, `startedAt`, `completedAt`,
`meta` (redacted: role, tier, prompt id and version, never prompt text).

## 9. Pyprmotion workspace

Navigation (registry): Overview, Users, Organizations, Series, Videos, Generation Jobs, Scenes and Assets, Providers, Models,
Cost Intelligence, Credits, Subscriptions, Publishing, Rendering, Storage, Alerts, Settings, Audit Log.
Built in Phase 1: Overview, Series, Videos (+ detail), Generation Jobs, Providers, Models, Cost Intelligence, Credits (ledger
view), Audit Log (filtered). Others render "Not built yet" with what they need.

**Overview.** Videos created, completed (published or approved), failed, long, shorts, series, published, scheduled, jobs by
status (live); cost today, this month, cost per completed video, most-used models, provider error rate (ledger); average
generation time ("Not measured" until Motion records step start/end per job); revenue, gross profit, margin ("Not available").

**Cost waterfall per video.** Operations map from Motion stages: concept → Planning, script → Script generation, chat → Chat
assistance, video → Scene generation (scene agent), image → Image generation, voice → Voice generation, render → Rendering,
metadata → Listing; Research, Music, Captions, Storage, CDN, Publishing and payment fees are listed with "Not recorded" until
Motion records them. Retries (attempt > 1) and failed attempts (status ≠ ok) are separate lines and stay in internal cost.
Drill-down: Organization (studio) → User (not recorded: single studio) → Series → Video → Job (stage run, version) →
Operation → Provider request → cost event. Levels Motion does not record are shown as "Not recorded", not invented.

**Model usage.** Per operation × provider × model: calls, share of the operation, success rate, p50 latency, retries, estimated
and actual cost, cost per call, served model when it differs (fallback). "Cheaper comparable model" uses Motion's evaluation
runs; Phase 1 shows the cheaper priced alternatives from the pricing registry for the same operation, without a quality claim.

**Pricing registry (Built).** `pricing_versions`: provider, model, operation (or `*`), unit kind (tokens, characters, images,
seconds, requests), unit size (e.g. 1,000,000), input / output / cached price per unit size as exact decimals, currency,
region, effective from / to, source (URL or note), last verified, active, created by. A change closes the current version
(`effective_to = now`) and inserts a new one in one transaction; old versions are never edited. A cost event stores the
`pricing_version_id` it was priced with at ingest, so history never moves. Manual adjustments go to `cost_adjustments`
(append-only, reason required). Provider invoice reconciliation is Deferred. **No prices are seeded from memory**: only the
Kokoro voice rate that Motion's own config states ($0.62 per 1M characters, source `motion/pipeline/voice.json`) is seeded;
other prices are entered by an admin with a source.

**Cost vs credits.** Internal cost = provider cost + infrastructure (render seconds, storage; priced only when a pricing row
exists). Effective cost per event: provider-reported actual cost when it is not an estimate, else the registry estimate, else
the product's own estimate (flagged). Credits are a separate ledger (`credit_ledger`: reserve, charge, release, refund, grant,
adjust; integer credits; idempotency key). Motion does not charge credits yet, so the Credits page shows the ledger (empty)
and says so. Revenue and margin wait for billing.

## 10. Pyprapply and Pyprboard workspaces (Built: structure; data Not connected)

Apply nav: Overview, Users, Organizations, Resumes, Job Applications, Job Tracker, Interviews, Question Bank, AI Usage,
Subscriptions, Credits, Support, Alerts, Settings, Audit Log. Overview tiles: users, resumes, applications tracked, interviews,
AI usage, active subscriptions, revenue, internal AI cost, failed processing jobs.
Board nav: Overview, Users, Organizations, Dashboards, Datasets, Data Sources, Queries, AI Usage, Sharing, Subscriptions,
Storage, Alerts, Settings, Audit Log. Tiles: dashboards, active dashboards, data sources, query executions and failures,
storage, AI usage, subscriptions, revenue, infrastructure cost.
Each tile is declared with the Admin API field it will read; until the product serves `/api/admin/v1/summary` the tile shows
"Not connected". No generated data.

## 11. Roles and permissions (Built)

Permissions: `portfolio.view`, `finance.view` (revenue, cost, margin), `users.view`, `subscriptions.modify`, `credits.adjust`,
`jobs.retry`, `providers.manage`, `models.manage`, `pricing.manage`, `admins.manage`, `audit.view`, `settings.manage`,
`costs.sync`. Product access = a role assignment's product scope (`*` or a list of app ids).

| Permission | Super | Finance | Operations | Support | Product | Analyst |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| portfolio.view | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| finance.view | ✓ | ✓ | ✓ |  |  | ✓ |
| users.view | ✓ |  | ✓ | ✓ | ✓ |  |
| subscriptions.modify | ✓ | ✓ |  |  |  |  |
| credits.adjust | ✓ | ✓ |  | ✓ |  |  |
| jobs.retry | ✓ |  | ✓ |  | ✓ |  |
| providers.manage, models.manage | ✓ |  | ✓ |  | ✓ |  |
| pricing.manage | ✓ | ✓ |  |  |  |  |
| costs.sync | ✓ | ✓ | ✓ |  |  |  |
| admins.manage | ✓ |  |  |  |  |  |
| audit.view | ✓ | ✓ | ✓ |  |  | ✓ |
| settings.manage | ✓ |  |  |  |  |  |

Enforced on the server in every page loader, route handler and server action (`requirePermission(session, perm, appId?)`);
the UI only hides what the server would refuse. High-risk actions (credit adjust, job retry, pricing change, admin and role
changes, deactivation) need a confirmation and a written reason, and are audited with before/after.

## 12. Audit (Built)

`pypr_admin.audit_events`: id, at, environment, admin id + email, action, product, target type, target id, before (jsonb),
after (jsonb), reason, ip, user agent, session id. A trigger rejects UPDATE and DELETE (append-only); the app role should hold
only INSERT/SELECT in production. Actions: `admin.login`, `admin.login_failed`, `admin.locked`, `admin.logout`,
`product.open`, `job.retry`, `credits.adjust`, `pricing.create`, `pricing.retire`, `cost.adjust`, `admin.create`,
`admin.deactivate`, `admin.reactivate`, `admin.roles`, `costs.sync`, `settings.change`. Payloads pass through `redact()`
(drops keys like password, token, secret, key, prompt, authorization; truncates long strings).

## 13. Money and ledgers (Built)

Money is integer micro-units (1 USD = 1,000,000) in `bigint`, converted from decimal strings without floating point
(`toMicros("0.000697")` → 697). Prices are `numeric(20,10)`; estimates are computed with BigInt and rounded half-up once.
`cost_events`, `cost_adjustments`, `credit_ledger` and `audit_events` are append-only (DB triggers). Currency is stored on
each row; non-USD rows need an exchange rate (multi-currency ready, USD only in Phase 1). Daily rollup:
`cost_daily` materialized view refreshed after each sync. Time ranges are computed in the admin's time zone (UTC default).

## 14. Design

Pypr tokens from `website/src/app/globals.css` (monochrome, lime brand, product accents for context only), Geist Sans and
Geist Mono, hairline borders, dense tables, side detail where useful, no gradients, glass, blobs or sparkles, restrained
150 ms transitions, honest loading / empty / error / partial states. Desktop first; tablet: collapsible nav, tables scroll
horizontally, switcher always reachable.

## 15. Security notes

No secrets in Git (`admin/.env.example`). The admin binds to the Tailscale IP on dev. Product tokens are per product and
environment; products store only their hash. The admin never stores raw prompts or provider payloads. Production deploy,
DNS for admin.pypr.work and the production database role need owner approval (CLAUDE.md).

## 16. Performance

Server-side pagination everywhere; indexes on (environment, product, occurred_at), (video_ref), (provider, model), (operation);
daily rollup view; sync is incremental by cursor; portfolio summaries cached for 60 s per environment.

## 17. Phases

**Phase 1 (this iteration):** admin auth, shell, registry, portfolio, selector, switcher, RBAC, audit, Motion overview, video
cost drill-down, models, providers, cost intelligence, pricing registry, credit ledger foundation, Motion Admin API, sync,
states, tests.
**Phase 2:** Motion operational controls beyond retry; customer identity and memberships; subscriptions and credits management
once billing exists; alerts and reconciliation; Apply and Board Admin APIs and dashboards; MFA (TOTP).
**Phase 3:** cross-product customer timeline, profitability analytics, anomaly detection, provider invoice reconciliation,
support tooling, forecasting.

### Phase 1 status (2026-11-21)

Built and checked on dev (`pypr-dev-db`, Motion on its dev server): migration `001_init.sql` applied; two admins provisioned
(one `super_admin`, one `read_only_analyst` scoped to `pyprapply` for permission checks); 78 real Motion cost events synced
(re-sync adds 0); every page renders with live Motion data; the scoped analyst is redirected to `/forbidden` on Motion pages and
on all Pypr-wide pages, and `/api/*` answers 401 without a session; 5 wrong passwords lock the email for 15 minutes (audited
`admin.locked`); a credit grant is recorded, idempotent and audited; the switcher (G then P, arrows, Enter) opens a product's
last section; ⌘K search finds Motion videos; no horizontal scroll at 390 px. `pnpm test`: 27 tests (money, pricing,
RBAC, credits, switcher, and the DB triggers: append-only audit, cost and credit rows, close-only prices, integer money
columns, idempotent sync per environment). Typecheck, lint and `next build` are clean.

Not exercised for real: a retry of a failed Motion video (no video was failed), production mode (typed confirmations, red
rule, `Secure` cookies), the Kokoro registry price (Motion's voice rows carry no character count yet, so they use Motion's own
estimate).

## 18. Assumptions

1. The platform repo hosts the admin (`pypr/admin`), because products are separate repos and must not be coupled.
2. "Separate schemas" = schema `pypr_admin` in the shared Postgres (dev: `pypr-dev-db`), never reading product schemas.
3. Product ids are `pyprapply`, `pyprboard`, `pyprmotion` (as in the brief); the website's ids stay as they are.
4. Motion's single studio maps to one organization "studio" with no per-user attribution.
5. Costs are USD; Motion's float `usd` is converted at the API boundary from its decimal text.
6. Dev uses `PYPR_ADMIN_ENV=development`; prod deployment is not part of this iteration.
7. Times show in UTC in Phase 1 (one admin time zone setting is deferred).
8. Admins are provisioned from the terminal only (`pnpm admin:create`); the Administrators page changes roles, product scope,
   status and sessions, but does not invite.
9. Motion has no customer credit charging yet, so its credit ledger holds only admin grants and adjustments.

## 19. Deferred and known gaps

Customer identity, organizations, memberships, subscriptions, invoices, revenue, MRR, gross margin; Apply and Board Admin
APIs; MFA; provider invoice reconciliation; alerts engine; scene-level cost attribution (Motion does not tag scene ids on
cost rows yet); storage, CDN, music, captions and publishing costs (Motion does not record them); average generation time;
global search over users and invoices; CSV export (designed: same filters, `finance.view` or `users.view` required, audited).
