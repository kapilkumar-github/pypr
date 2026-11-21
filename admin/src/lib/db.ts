import pg from "pg";

/** One pool per process, schema pypr_admin first on the search path. Scripts load .env.local themselves (loadEnv). */
let pool: pg.Pool | null = null;
export function db(): pg.Pool {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set (admin/.env.local)");
    pool = new pg.Pool({ connectionString: url, max: 5, options: "-c search_path=pypr_admin" });
  }
  return pool;
}
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await db().connect();
  try {
    await c.query("begin");
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}
/** For node scripts: read admin/.env.local into process.env (Next does this itself). */
export function loadEnv(path = new URL("../../.env.local", import.meta.url)) {
  try { process.loadEnvFile(path); } catch { /* none: rely on the real environment */ }
}
