# Pypr

Platform repository for the Pypr product ecosystem: shared docs, product registry, and (later) the `pypr` CLI and infrastructure code.

| Path | What | Status |
|---|---|---|
| `website/` | pypr.work landing page (Next.js). Same repo; Vercel root directory = `website`. | Implemented, builds locally, not deployed |
| `config/products.yaml` | Product registry | Proposed schema, unused |
| `docs/` | Architecture, deployment, operations | See each file's status notes |
| `cli/` | `pypr` CLI (Go) | Not started |
| `infrastructure/` | Terraform | Not started |

Existing products live outside this tree and are not moved: `~/workspace/apply` (PyprApply), `~/workspace/supaboard` (PyprBoard).

Start with `CLAUDE.md`.
