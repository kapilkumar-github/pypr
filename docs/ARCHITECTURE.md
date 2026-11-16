# Architecture

Status key: **Implemented** (verified locally) · **Proposed** (agreed direction, not built).

## Principles
Simplest reliable design. Independent products. No premature infrastructure.

## Environments
- DEV: this server. Source, Docker Compose deps, builds, admin CLI. **Implemented** (pre-existing).
- PROD frontends: Vercel via Git integration. **Proposed** (website prepared, not connected).
- PROD backends: GCP Cloud Run + Artifact Registry, Secret Manager, Cloud Logging/Monitoring. **Proposed**. Nothing provisioned, gcloud not installed.

## Repositories
Independent repo per product. Platform repo (`~/workspace/pypr`) holds docs, config, later CLI and Terraform. `website/` lives in this repo; Vercel builds it with root directory `website`. Remote: `pyprwork/pypr`. Existing product repos stay at their current paths.

## Product isolation (Proposed)
Per service: own Cloud Run service, service account, secrets, logs, naming `pypr-<product>-<service>` (e.g. `pypr-flow-worker`). One product ≠ one service. Start in one GCP project; per-service naming and identities keep a later split into separate projects cheap.

## Databases (Proposed, decide per product)
Cloud SQL Postgres, Supabase Postgres, or Firestore. Not chosen. Cloud SQL has a fixed monthly cost even when idle; evaluate before provisioning.

## CLI language: Go (recommended)
Single static binary, trivial global install (`~/.local/bin`, already on PATH), strong subprocess handling for wrapping gcloud/docker/terraform/git, clear exit codes, Go already installed. Bash gets fragile past a few commands; Node adds a runtime dependency to an ops tool. Config: `config/products.yaml`. Not started.
