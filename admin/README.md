# Pypr Admin

Internal administration for every Pypr product (admin.pypr.work). Spec, architecture, API contract, permission matrix and
deferred work: [`docs/PYPR_ADMIN_REQUIREMENTS.md`](../docs/PYPR_ADMIN_REQUIREMENTS.md).

## Run it

```bash
cd admin
pnpm install
cp .env.example .env.local          # fill DATABASE_URL, a 32+ char PYPR_ADMIN_SESSION_PEPPER, product Admin API tokens
pnpm db:migrate                     # creates schema pypr_admin (idempotent, additive)
PYPR_ADMIN_PASSWORD='…' pnpm admin:create --email you@pypr.work --name "You" --role super_admin
pnpm costs:sync                     # pull cost events from connected products (also: "Sync costs" in the UI)
pnpm dev                            # http://127.0.0.1:3300
```

There is no sign-up. `admin:create` makes an admin or resets their password (ending their sessions). Roles: `super_admin`,
`finance_admin`, `operations_admin`, `product_admin`, `support_admin`, `read_only_analyst`; `--scope pyprmotion,pyprapply`
limits one to products (default `*`). Pypr-wide pages need a `*` grant.

## Connect a product

1. The product serves `GET /api/admin/v1/summary` and `GET /api/admin/v1/cost-events?after=&limit=` (contract in the doc, section 8;
   Motion's is `motion/app/src/lib/adminApi.ts`), guarded by a bearer token whose sha256 it keeps as `PYPR_ADMIN_TOKEN_SHA256`.
2. Add it to `src/registry/connections.ts` and set its URL and token env vars here.
3. Its registry entry in `src/registry/applications.tsx` gets a dashboard and sections; everything else (switcher, nav,
   permissions, ledger, audit) needs no change.

## Checks

```bash
pnpm test        # money, pricing, RBAC, credits, switcher; DB triggers when DATABASE_URL is set (rolled back)
pnpm typecheck && pnpm lint && pnpm build
```

## Rollout

Admin data lives in schema `pypr_admin` of each environment's shared Postgres. Production needs its own
`PYPR_ADMIN_ENV=production` deployment (red top rule and typed confirmations), HTTPS (cookies become `Secure`), private
network or an IP allow-list in front, and a scheduled `pnpm costs:sync` (e.g. every 15 minutes). Deploy by pushing to main,
like the other Pypr apps; nothing is deployed from the CLI.
