// node --experimental-strip-types --test tests/discovery.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { day, eventsInView, eventsNear, sessionsFor, upcoming, widened } from "../lib/events.ts";
import { daysOld, distanceMeters, hoursFor, hoursStale, hoursToday, traditionPosition, webUrl } from "../lib/visit.ts";

const now = Date.parse("2026-03-08T07:00:00Z");
const at = days => new Date(now + days * day).toISOString();

function series(type, days) {
  return {
    id: type + days,
    event_type: type,
    status: "approved",
    sessions: [{ starts_at: at(days), ends_at: null }],
  };
}

test("only approved, unexpired series appear, with the ongoing or next session first in time", () => {
  const sessions = sessionsFor({ occurrences: [
    { starts_at: at(2), url: "https://example.org/details" },
    { starts_at: at(-2), ends_at: at(0) },
    { starts_at: at(-1), ends_at: at(1) },
  ] });
  const event = { ...series("class", -2), sessions };
  const results = upcoming([series("workshop", -1), event, { ...series("class", 1), status: "pending" }], now);
  assert.equal(results.length, 1);
  assert.equal(results[0].sessions.length, 3);
  assert.equal(results[0].next.starts_at, at(-1));
  assert.equal(upcoming([event], now + day)[0].next.url, "https://example.org/details");
  assert.deepEqual(upcoming([event], now + 2 * day), []);
  assert.deepEqual(sessionsFor({ occurrences: [], starts_at: at(1), ends_at: null }), series("class", 1).sessions);
});

test("each visible type independently stops at its first nonempty 7, 30 or 90 day window", () => {
  const rows = [
    ...[7, 8, 45].map(days => series("class", days)),
    ...[8, 30, 31].map(days => series("market", days)),
    ...[42, 90, 91].map(days => series("festival", days)),
    series("other", 91),
  ];
  const candidates = upcoming(rows, now);
  const visible = eventsInView(candidates, now);
  assert.deepEqual(visible.map(e => e.id), ["class7", "market8", "market30", "festival42", "festival90"]);
  assert.deepEqual(visible.map(e => widened(e, now)), [false, true, true, true, true]);
  const panned = eventsInView(candidates.filter(e => e.id !== "class7"), now);
  assert.ok(panned.some(e => e.id === "class8"));
});

test("widened types stop at three pins and keep representation in a busy viewport", () => {
  const rare = [32, 40, 42, 55, 66].map(days => series("festival", days));
  assert.equal(eventsInView(upcoming(rare, now), now).length, 3);
  const busy = Array.from({ length: 30 }, (_, i) => series("class", (i + 1) / 10));
  const results = eventsInView(upcoming([...busy, ...rare], now), now);
  assert.equal(results.length, 20);
  assert.equal(results.at(-1).id, "festival32");
});

test("Midtown includes Japan Society even when a sooner exhibition is across town", () => {
  const origin = { lat: 40.7536, lng: -73.9832 };
  const events = upcoming([
    { ...series("exhibition", 3), lat: 40.719988, lng: -74.007939 },
    { ...series("exhibition", 25), lat: 40.752446, lng: -73.968313 },
  ], now);
  const local = eventsNear(events, now, event => distanceMeters(event, origin));
  assert.equal(local.fallback, false);
  assert.deepEqual(local.events.map(e => e.id), ["exhibition25"]);
});

test("the 3 km boundary is inclusive and local events keep the per-type time windows", () => {
  const events = upcoming([
    { ...series("market", 1), meters: 3001 }, { ...series("market", 90), meters: 3000 },
    { ...series("class", 7), meters: 2500 }, { ...series("class", 8), meters: 100 },
  ], now);
  const local = eventsNear(events, now, e => e.meters);
  assert.equal(local.fallback, false);
  assert.deepEqual(local.events.map(e => e.id), ["class7", "market90"]);
});

test("outside the radius, frame the three closest eligible events in session order or show a true empty state", () => {
  const events = upcoming([
    { ...series("market", 1), meters: 14000 }, { ...series("class", 3), meters: 6500 },
    { ...series("workshop", 2), meters: 7000 }, { ...series("festival", 42), meters: 3001 },
    { ...series("exhibition", 91), meters: 100 }, { ...series("tea", -1), meters: 20 },
    { ...series("tea", 5), meters: 10, status: "pending" },
  ], now);
  const fallback = eventsNear(events, now, e => e.meters);
  assert.equal(fallback.fallback, true);
  assert.deepEqual(fallback.events.map(e => e.id), ["workshop2", "class3", "festival42"]);
  assert.deepEqual(eventsNear(events.slice(-1), now, e => e.meters), { events: [], fallback: false });
  assert.deepEqual(eventsNear([], now, () => 0), { events: [], fallback: false });
});

test("NYC hours distinguish closed, unknown, split and overnight shifts", () => {
  const hours = { sat: [["20:00", "03:30"]], sun: [["09:00", "12:00"], ["13:00", "19:00"]], mon: [] };
  assert.equal(hoursFor(hours, "Mon"), "Closed");
  assert.equal(hoursFor(hours, "Tue"), null);
  assert.equal(hoursToday(null, now), null);
  assert.equal(hoursToday({ mon: [] }, now), null);
  assert.equal(hoursToday(hours, now).open, true); // Sunday 03:00 EDT after the spring change
  assert.equal(hoursToday(hours, Date.parse("2026-03-08T16:00:00Z")).open, false);
  assert.equal(hoursToday(hours, Date.parse("2026-03-08T17:00:00Z")).open, true);
  assert.equal(hoursToday(hours, now + day).open, false);
  assert.equal(daysOld("2026-03-08T04:59:00Z", now), 1);
  assert.equal(hoursFor({ tue: [["00:00", "24:00"]] }, "Tue"), "24 hours");
  assert.equal(hoursStale(at(-90), now), false);
  assert.equal(hoursStale(at(-90), now + 1), true);
  assert.equal(hoursStale(null, now), false);
});

test("spectrum requires three votes or an admin value, including zero", () => {
  const shop = { tradition: 0.8, tradition_votes: 2, tradition_admin: null };
  assert.equal(traditionPosition(shop), null);
  assert.equal(traditionPosition({ ...shop, tradition_votes: 3 }), 0.8);
  assert.equal(traditionPosition({ ...shop, tradition_admin: 0 }), 0);
});

test("external source links must be web URLs", () => {
  assert.equal(webUrl("https://example.org/details"), "https://example.org/details");
  assert.equal(webUrl("javascript:alert(1)"), null);
  assert.equal(webUrl("bad url"), null);
});
