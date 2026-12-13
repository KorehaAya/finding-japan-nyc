// node --experimental-strip-types --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { answerArgs, newestFirst, readStamp, visitDay, visitPosition } from "../lib/stamps.ts";
import { clearFindIntents, findIntent, rememberFindIntent } from "../lib/find-intent.ts";

const visit = {
  id: "stamp", user_id: "me", shop_id: "tea", visit_date: "2026-12-12", collected_at: "2026-12-13T03:40:00Z",
  design_snapshot: { shop_name: "Sample data", seed: 245, category: "cafe_tea", series: "community" },
  distance_band: "under_100m", like_level: null, open_status: null, tradition_vote: null, found: null, find_item: null,
};

test("each collect uses one fresh, high-accuracy reading and never starts a watch", async () => {
  const coords = { latitude: 40.75, longitude: -73.98, accuracy: 20 };
  const calls = [];
  const geo = {
    getCurrentPosition(ok, denied, options) {
      calls.push(options);
      ok({ coords });
    },
  };
  assert.equal(await visitPosition(geo), coords);
  assert.deepEqual(calls, [{ enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }]);
  await assert.rejects(visitPosition({ getCurrentPosition: (_, denied) => denied(new Error("denied")) }), /denied/);
});

test("a Find intent is scoped to the shop and expires at 24 hours", t => {
  const storage = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => storage.get(key), removeItem: key => storage.delete(key),
    setItem: (key, value) => storage.set(key, value),
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
  const day = 24 * 60 * 60 * 1000;
  rememberFindIntent("tea", "sencha", 1);
  rememberFindIntent("tea", "  matcha tin ", 99);
  rememberFindIntent("paper", "notebook", 100);
  assert.equal(findIntent("other", 100), undefined);
  assert.deepEqual(findIntent("tea", 98 + day), { shop_id: "tea", item_name: "matcha tin", at: 99 });
  assert.equal(findIntent("tea", 99 + day), undefined);
  assert.equal(findIntent("paper", 99 + day).item_name, "notebook");
  clearFindIntents();
  assert.equal(findIntent("paper", 101), undefined);
  rememberFindIntent("tea", "   ", 500);
  assert.equal(findIntent("tea", 501), undefined);
  rememberFindIntent("tea", "future", 800);
  assert.equal(findIntent("tea", 799), undefined);
});

test("an unanswered sheet does not invoke the RPC and skipped answers are absent", () => {
  assert.equal(answerArgs("a", {}), null);
  assert.equal(answerArgs("a", { p_like_level: undefined }), null);
  assert.deepEqual(answerArgs("a", { p_open_status: "moved", p_like_level: undefined }),
    { p_stamp_id: "a", p_open_status: "moved" });
  const choices = { p_open_status: "open", p_like_level: 5, p_tradition_vote: 1, p_found: "browsing" };
  assert.deepEqual(answerArgs("a", choices), { p_stamp_id: "a", ...choices });
});

test("the seal uses the snapshot and NYC visit day even past midnight UTC", () => {
  const page = readStamp(visit, "me");
  assert.equal(visitDay(page.visit_date), "Dec 12, 2026");
  assert.equal(page.design_snapshot.shop_name, "Sample data");
  assert.equal(page.design_snapshot.seed, 245);
  assert.equal("distance_band" in page, false);
  assert.equal("user_id" in page, false);
  assert.throws(() => readStamp(visit, "someone else"));
});

test("one page per visit, including another day at the same shop, newest first", () => {
  const later = { ...visit, id: "later", visit_date: "2026-12-13", collected_at: "2026-12-13T05:05:00Z" };
  assert.deepEqual(newestFirst([visit, later]).map(s => s.id), ["later", "stamp"]);
});
