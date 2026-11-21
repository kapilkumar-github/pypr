import { test } from "node:test";
import assert from "node:assert/strict";
import { hrefFor, moveIndex, parseAppPath, readLast, writeLast } from "../src/lib/switcher.ts";

test("parseAppPath", () => {
  assert.deepEqual(parseAppPath("/apps/pyprmotion/videos/abc"), { app: "pyprmotion", section: "videos" });
  assert.deepEqual(parseAppPath("/apps/pyprapply"), { app: "pyprapply", section: "" });
  assert.equal(parseAppPath("/costs"), null);
});

test("last section round-trips through the cookie and ignores unknown apps or unsafe values", () => {
  const c = writeLast({}, "pyprmotion", "costs");
  assert.deepEqual(readLast(c, ["pyprmotion"]), { pyprmotion: "costs" });
  assert.deepEqual(readLast(encodeURIComponent("evil:x,pyprmotion:../../etc"), ["pyprmotion"]), {});
  assert.deepEqual(readLast(undefined, ["pyprmotion"]), {});
});

test("switching opens the remembered section only while it still exists", () => {
  const app = { id: "pyprmotion", route: "/apps/pyprmotion", sections: ["videos", "costs"] };
  assert.equal(hrefFor(app, { pyprmotion: "costs" }), "/apps/pyprmotion/costs");
  assert.equal(hrefFor(app, { pyprmotion: "gone" }), "/apps/pyprmotion");
  assert.equal(hrefFor(app, {}), "/apps/pyprmotion");
});

test("keyboard movement wraps", () => {
  assert.equal(moveIndex(0, "ArrowUp", 4), 3);
  assert.equal(moveIndex(3, "ArrowDown", 4), 0);
  assert.equal(moveIndex(2, "Home", 4), 0);
  assert.equal(moveIndex(0, "End", 4), 3);
  assert.equal(moveIndex(1, "x", 4), 1);
  assert.equal(moveIndex(0, "f", 0), 0, "typing into an empty list is never swallowed");
  assert.equal(moveIndex(0, "ArrowDown", 0), 0);
});
