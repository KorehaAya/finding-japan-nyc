import { test } from "node:test";
import assert from "node:assert/strict";
import { bestRemoval, freshness, keywords, meaningful, results, searchArgs, withoutTag } from "../lib/search.ts";
import { markReminder, visitDateKey } from "../lib/reminders.ts";

const query = { ...keywords("Uji Matcha Tin"), category: "grocery", fallback: false };
const lead = { seen_at: "2026-12-12T18:00:00Z", source_level: "official", age_days: 1 };

test("empty input and keyboard runs are skipped before parsing multilingual searches", () => {
  for (const text of ["  ", "?", "???", "asdfgh", "Qwerty", "zzz"]) assert.equal(meaningful(text), false);
  for (const text of ["ほぼ日手帳 2027", "附近的日本文具店", "茶", "Uji Matcha", "40 g"]) assert.ok(meaningful(text));
});

test("simple matches keep the original words and deduplicate the lowercase tags", () => {
  const simple = keywords("  Uji  Tin tin  ");
  assert.deepEqual(simple.tags, ["uji", "tin"]);
  assert.equal(simple.item_name, "Uji  Tin tin");
  assert.equal(simple.fallback, true);
  assert.deepEqual(searchArgs(simple), { p_tags: simple.tags, p_item: simple.item_name, p_limit: 50 });
});

test("removing a detail preserves the item and ranking hint, category browse omits the item", () => {
  const edited = withoutTag(query, "tin");
  assert.deepEqual(searchArgs(edited, { lat: 40, lng: -74 }), {
    p_item: "Uji Matcha Tin", p_category: "grocery", p_tags: ["uji", "matcha"], p_limit: 50, p_lat: 40, p_lng: -74,
  });
  assert.deepEqual(query.tags, ["uji", "matcha", "tin"]);
  assert.deepEqual(searchArgs({ ...query, mode: "category" }), { p_category: "grocery", p_limit: 50 });
});

test("the no-results suggestion probes each single removal and picks the biggest gain", async () => {
  const probes = [];
  const best = await bestRemoval(query, async variant => {
    probes.push(variant.tags);
    return variant.tags.includes("matcha") ? 2 : 6;
  });
  assert.deepEqual(probes, [["matcha", "tin"], ["uji", "tin"], ["uji", "matcha"]]);
  assert.deepEqual(best, { tag: "matcha", gain: 6 });
  assert.equal(await bestRemoval({ ...query, tags: [] }, async () => 12), undefined);
});

test("RPC order and valid evidence survive, likely and category rows never inherit sightings", () => {
  const row = { shop_id: "a", match_kind: "lead", best_sighting: lead };
  const hits = results([
    row, { ...row, shop_id: "b", best_sighting: { ...lead, age_days: 180 } },
    { ...row, best_sighting: { ...lead, age_days: 181 } },
    { ...row, best_sighting: { ...lead, source_level: null } },
    { ...row, best_sighting: { ...lead, seen_at: null } },
    { ...row, best_sighting: null },
    { ...row, shop_id: "c", match_kind: "likely" },
  ], "item");
  assert.deepEqual(hits.map(h => [h.id, h.kind]), [["a", "lead"], ["b", "lead"], ["c", "likely"]]);
  assert.equal(hits[0].sighting, lead);
  assert.equal(hits[2].sighting, null);
  assert.equal(results([row], "category")[0].sighting, null);
});

test("freshness switches at 31 and 91 days", () => {
  assert.equal(freshness(1).seen, "Seen 1 day ago");
  assert.equal(freshness(30).label, "Recent");
  assert.deepEqual(freshness(31), { label: "May have changed", seen: "Seen 4 weeks ago" });
  assert.equal(freshness(90).label, "May have changed");
  assert.equal(freshness(91).label, "Old lead");
});

test("reminders expire at New York midnight and never store a location", () => {
  const before = visitDateKey(Date.parse("2026-07-04T03:59:59Z"));
  const after = visitDateKey(Date.parse("2026-07-04T04:00:00Z"));
  assert.equal(before, "2026-07-03");
  assert.equal(after, "2026-07-04");
  let state;
  const store = { getItem: () => state, setItem: (_key, value) => { state = value; } };
  assert.equal(markReminder(store, before, "a"), true);
  assert.equal(markReminder(store, before, "a"), false);
  assert.equal(markReminder(store, before, "b"), true);
  assert.equal(markReminder(store, after, "a"), true);
  assert.deepEqual(JSON.parse(state), { day: after, ids: ["a"] });
  assert.equal(markReminder({ getItem() { throw Error(); } }, after, "b"), false);
});
