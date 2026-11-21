// Pull new cost events from every connected product into the ledger. Run by hand, from cron, or the "Sync now" button.
// Usage: pnpm costs:sync
import { db, loadEnv } from "../src/lib/db.ts";
import { syncAll } from "../src/lib/sync.ts";

loadEnv();
for (const r of await syncAll()) console.log(`${r.product}: ${r.state} +${r.added} (${r.skipped} already there or skipped)${r.message ? ` - ${r.message}` : ""}`);
await db().end();
