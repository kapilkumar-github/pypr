-- Pypr Admin, schema pypr_admin (docs/PYPR_ADMIN_REQUIREMENTS.md). Additive only; never touches other schemas.
create schema if not exists pypr_admin;
set search_path = pypr_admin;

-- shared helper: append-only tables reject UPDATE and DELETE
create or replace function pypr_admin.append_only() returns trigger language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = 'P0001';
end $$;

-- ── administrators (separate from every product's customer accounts)
create table if not exists admin_users (
  id              uuid primary key default gen_random_uuid(),
  email           text not null unique check (email = lower(email)),
  name            text not null,
  password_hash   text not null,                        -- scrypt$N$r$p$salt$hash
  status          text not null default 'active' check (status in ('active', 'deactivated')),
  mfa             jsonb,                                -- MFA-ready: {method, secretRef, enabledAt}; TOTP not built yet
  session_version int  not null default 1,              -- bump = every session of this admin ends
  created_at      timestamptz not null default now(),
  created_by      uuid references admin_users(id),
  last_login_at   timestamptz,
  deactivated_at  timestamptz
);

create table if not exists admin_roles (
  id          text primary key,                         -- super_admin, finance_admin, ...
  name        text not null,
  description text not null,
  permissions text[] not null
);

create table if not exists admin_role_assignments (
  admin_id      uuid not null references admin_users(id) on delete cascade,
  role_id       text not null references admin_roles(id),
  product_scope text[] not null default '{*}',          -- '*' or application ids
  granted_at    timestamptz not null default now(),
  granted_by    uuid references admin_users(id),
  primary key (admin_id, role_id)
);

create table if not exists admin_sessions (
  id             text primary key,                      -- sha256(token + pepper), hex; the token itself is never stored
  admin_id       uuid not null references admin_users(id) on delete cascade,
  version        int  not null,                         -- admin_users.session_version at sign-in
  created_at     timestamptz not null default now(),
  last_seen_at   timestamptz not null default now(),
  expires_at     timestamptz not null,
  revoked_at     timestamptz,
  ip             text,
  user_agent     text
);
create index if not exists admin_sessions_admin_idx on admin_sessions (admin_id);

create table if not exists login_attempts (
  id     bigserial primary key,
  email  text not null,
  ip     text,
  ok     boolean not null,
  at     timestamptz not null default now()
);
create index if not exists login_attempts_email_idx on login_attempts (email, at desc);
create index if not exists login_attempts_ip_idx on login_attempts (ip, at desc);

-- ── audit (immutable)
create table if not exists audit_events (
  id           bigserial primary key,
  at           timestamptz not null default now(),
  environment  text not null,
  admin_id     uuid,
  admin_email  text,
  action       text not null,
  product      text,
  target_type  text,
  target_id    text,
  before       jsonb,
  after        jsonb,
  reason       text,
  ip           text,
  user_agent   text,
  session_id   text
);
create index if not exists audit_events_at_idx on audit_events (at desc);
create index if not exists audit_events_product_idx on audit_events (product, at desc);
create index if not exists audit_events_action_idx on audit_events (action, at desc);
drop trigger if exists audit_events_append_only on audit_events;
create trigger audit_events_append_only before update or delete on audit_events for each row execute function pypr_admin.append_only();

-- ── pricing registry (versioned; rows are closed, never edited)
create table if not exists pricing_versions (
  id               bigserial primary key,
  provider         text not null,
  model            text not null,
  operation        text not null default '*',
  unit_kind        text not null check (unit_kind in ('tokens', 'characters', 'images', 'seconds', 'requests')),
  unit_size        bigint not null default 1 check (unit_size > 0),   -- prices are per this many units (e.g. 1000000 tokens)
  input_price      numeric(20,10),
  output_price     numeric(20,10),
  cached_price     numeric(20,10),
  unit_price       numeric(20,10),                                     -- for single-unit kinds (images, seconds, requests, characters)
  currency         text not null default 'USD',
  region           text not null default 'global',
  effective_from   timestamptz not null,
  effective_to     timestamptz,
  source           text not null,
  last_verified_at timestamptz not null,
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  created_by       uuid references admin_users(id),
  check (effective_to is null or effective_to > effective_from)
);
create index if not exists pricing_lookup_idx on pricing_versions (provider, model, operation, effective_from desc);
-- only closing a version (effective_to, active) is allowed; prices and identity are immutable
create or replace function pypr_admin.pricing_close_only() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'pricing_versions rows are never deleted' using errcode = 'P0001'; end if;
  if (new.provider, new.model, new.operation, new.unit_kind, new.unit_size, new.input_price, new.output_price, new.cached_price, new.unit_price, new.currency, new.region, new.effective_from, new.source)
     is distinct from (old.provider, old.model, old.operation, old.unit_kind, old.unit_size, old.input_price, old.output_price, old.cached_price, old.unit_price, old.currency, old.region, old.effective_from, old.source)
  then raise exception 'pricing versions are immutable; add a new version' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists pricing_versions_close_only on pricing_versions;
create trigger pricing_versions_close_only before update or delete on pricing_versions for each row execute function pypr_admin.pricing_close_only();

-- ── internal cost ledger (append-only; money in micro-units: 1 USD = 1,000,000)
create table if not exists cost_events (
  id                      bigserial primary key,
  product                 text not null,
  environment             text not null,
  source_id               text not null,
  occurred_at             timestamptz not null,
  user_ref                text,
  org_ref                 text,
  series_ref              text,
  video_ref               text,
  video_version           int,
  scene_ref               text,
  job_ref                 text,
  operation               text not null,
  provider                text not null,
  model                   text,
  model_version           text,
  request_id              text,
  attempt                 int,
  status                  text not null,
  failure_reason          text,
  unit_kind               text,
  input_units             bigint,
  output_units            bigint,
  cached_units            bigint,
  images                  int,
  audio_seconds           numeric(12,3),
  video_seconds           numeric(12,3),
  render_seconds          numeric(12,3),
  storage_bytes           bigint,
  latency_ms              int,
  reported_cost_micros    bigint,               -- what the product recorded
  reported_is_estimate    boolean not null,
  estimated_cost_micros   bigint,               -- from pricing_versions at occurred_at
  pricing_version_id      bigint references pricing_versions(id),
  currency                text not null default 'USD',
  exchange_rate           numeric(18,8),        -- to USD; required when currency <> 'USD'
  started_at              timestamptz,
  completed_at            timestamptz,
  meta                    jsonb not null default '{}',
  ingested_at             timestamptz not null default now(),
  unique (product, environment, source_id),
  check (currency = 'USD' or exchange_rate is not null)
);
create index if not exists cost_events_time_idx on cost_events (environment, product, occurred_at desc);
create index if not exists cost_events_video_idx on cost_events (product, video_ref);
create index if not exists cost_events_model_idx on cost_events (provider, model);
create index if not exists cost_events_op_idx on cost_events (operation);
drop trigger if exists cost_events_append_only on cost_events;
create trigger cost_events_append_only before update or delete on cost_events for each row execute function pypr_admin.append_only();

create table if not exists cost_adjustments (
  id            bigserial primary key,
  product       text not null,
  environment   text not null,
  target_type   text not null,            -- video, series, provider_invoice, ...
  target_id     text not null,
  amount_micros bigint not null,          -- signed
  currency      text not null default 'USD',
  reason        text not null check (length(reason) > 2),
  admin_id      uuid references admin_users(id),
  at            timestamptz not null default now()
);
drop trigger if exists cost_adjustments_append_only on cost_adjustments;
create trigger cost_adjustments_append_only before update or delete on cost_adjustments for each row execute function pypr_admin.append_only();

-- ── customer credits (separate from internal cost; integer credits)
create table if not exists credit_ledger (
  id              bigserial primary key,
  product         text not null,
  environment     text not null,
  account_ref     text not null,          -- user or organization reference in the product
  entry_type      text not null check (entry_type in ('grant', 'reserve', 'release', 'charge', 'refund', 'adjust')),
  amount          bigint not null,        -- signed effect on the available balance
  idempotency_key text not null,
  related_ref     text,                   -- video, job, invoice
  reason          text,
  admin_id        uuid references admin_users(id),
  at              timestamptz not null default now(),
  unique (product, environment, idempotency_key)
);
create index if not exists credit_ledger_account_idx on credit_ledger (product, environment, account_ref, at);
drop trigger if exists credit_ledger_append_only on credit_ledger;
create trigger credit_ledger_append_only before update or delete on credit_ledger for each row execute function pypr_admin.append_only();

-- ── sync state
create table if not exists sync_state (
  product      text not null,
  environment  text not null,
  cursor       text,
  last_run_at  timestamptz,
  last_ok_at   timestamptz,
  last_error   text,
  events_total bigint not null default 0,
  primary key (product, environment)
);

-- ── daily rollup (refreshed after each sync)
create materialized view if not exists cost_daily as
  select environment, product, (occurred_at at time zone 'UTC')::date as day, operation, provider, coalesce(model, '') as model,
         count(*) as events,
         count(*) filter (where status not in ('ok', 'unknown')) as failures,
         count(*) filter (where attempt > 1) as retries,
         sum(coalesce(case when not reported_is_estimate then reported_cost_micros end, estimated_cost_micros, reported_cost_micros, 0)) as cost_micros
  from cost_events group by 1, 2, 3, 4, 5, 6;
create unique index if not exists cost_daily_key on cost_daily (environment, product, day, operation, provider, model);

-- ── roles (permissions per docs section 11)
insert into admin_roles (id, name, description, permissions) values
  ('super_admin', 'Super Admin', 'Everything, including administrators and settings.',
   '{portfolio.view,finance.view,users.view,subscriptions.modify,credits.adjust,jobs.retry,providers.manage,models.manage,pricing.manage,costs.sync,admins.manage,audit.view,settings.manage}'),
  ('finance_admin', 'Finance Admin', 'Revenue, costs, pricing, subscriptions and credits.',
   '{portfolio.view,finance.view,subscriptions.modify,credits.adjust,pricing.manage,costs.sync,audit.view}'),
  ('operations_admin', 'Operations Admin', 'Jobs, providers, models and costs.',
   '{portfolio.view,finance.view,users.view,jobs.retry,providers.manage,models.manage,costs.sync,audit.view}'),
  ('support_admin', 'Support Admin', 'Customers and credits, no financial totals.',
   '{portfolio.view,users.view,credits.adjust}'),
  ('product_admin', 'Product Admin', 'Runs the products in scope: jobs, providers and models.',
   '{portfolio.view,users.view,jobs.retry,providers.manage,models.manage}'),
  ('read_only_analyst', 'Read-only Analyst', 'Reads everything financial and the audit log; changes nothing.',
   '{portfolio.view,finance.view,audit.view}')
on conflict (id) do update set name = excluded.name, description = excluded.description, permissions = excluded.permissions;

-- ── the one price with a written source in the repos (Motion pipeline/voice.json): Kokoro via OpenRouter
insert into pricing_versions (provider, model, operation, unit_kind, unit_size, unit_price, currency, effective_from, source, last_verified_at)
select 'openrouter', 'hexgrad/kokoro-82m', 'voice_generation', 'characters', 1000000, 0.62, 'USD', '2026-01-01T00:00:00Z',
       'motion repo pipeline/voice.json and costs ledger note ("$0.62 per million characters")', '2026-11-21T00:00:00Z'
where not exists (select 1 from pricing_versions where provider = 'openrouter' and model = 'hexgrad/kokoro-82m');

create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now());
