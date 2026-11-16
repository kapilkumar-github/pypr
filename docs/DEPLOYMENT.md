# Deployment

## Website → Vercel (Proposed; website builds locally, nothing deployed)
1. Create a GitHub repo for `website/` and push (needs approval; `gh` is absent, an SSH key exists).
2. Import into Vercel: framework Next.js, repo root, pnpm defaults.
3. Add domain `pypr.work` in Vercel; set DNS at the registrar as Vercel instructs.
No environment variables required.

## Connecting this server to GCP (Proposed, not executed)
1. Install gcloud via Google's apt repository (system change; needs approval).
2. `gcloud auth login --no-launch-browser` (headless user login). No JSON keys.
3. `gcloud projects list`; decide project ID and region (decision pending).
4. Set a billing budget and alerts before creating anything.
5. Enable only needed APIs. Create a deployer service account and use impersonation. CI later via Workload Identity Federation.
6. Terraform with remote state in a GCS bucket (versioned, restricted).

## Backend deploys (Proposed, Phase 6)
Build image → Artifact Registry (tag with commit SHA) → Cloud Run revision → verify health. Rollback by shifting traffic to the previous revision. Check migration backward compatibility before any rollback.
