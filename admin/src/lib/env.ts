/** Which environment this admin deployment serves (docs 6). One deployment = one environment. */
export type Env = "development" | "qa" | "staging" | "production";
export const ENV_LABEL: Record<Env, string> = { development: "Development", qa: "QA", staging: "Staging", production: "Production" };
export function environment(): Env {
  const e = (process.env.PYPR_ADMIN_ENV ?? "development").toLowerCase();
  return e === "production" || e === "staging" || e === "qa" ? e : "development";
}
