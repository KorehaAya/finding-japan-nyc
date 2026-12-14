// node --experimental-strip-types --test tests/pin-groups.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { eventGroups, groupTitle, separationCamera } from "../lib/map/event-groups.ts";

function event(id, x, y, venue = {}) {
  return {
    id: String(id), lng: x, lat: y,
    next: { starts_at: new Date(Date.UTC(2026, 11, id)).toISOString() },
    ...venue,
  };
}

// A flat, one-pixel-per-unit test projection. The adapter supplies the real
// perspective projection in the browser.
function viewport(events, maxZoom = 20) {
  return {
    width: 402, height: 600,
    position: { zoom: 15, center: { lat: 300, lng: 201 }, pitch: 50, bearing: -8 },
    maxZoom,
    visible: new Map(events.map(e => [e.id, { x: e.lng, y: e.lat }])),
    pointAt: ({ x, y }) => ({ lng: x, lat: y }),
    projectAt: (p, center, zoom) => ({
      x: 201 + (p.lng - center.lng) * 2 ** (zoom - 15),
      y: 300 + (p.lat - center.lat) * 2 ** (zoom - 15),
    }),
  };
}

test("a chain of overlapping icons becomes one centred, chronological group", () => {
  const events = [event(3, 100, 200), event(1, 180, 200), event(2, 140, 200), event(4, 300, 400)];
  const [group, single] = eventGroups(events, viewport(events));
  assert.deepEqual(group.events.map(e => e.id), ["1", "2", "3"]);
  assert.deepEqual(group.center, { lng: 140, lat: 200 });
  assert.equal(groupTitle(group.events), "3 events nearby");
  assert.deepEqual(single.events, [events[3]]);
  assert.deepEqual(events.map(e => e.id), ["3", "1", "2", "4"]);
});

test("simultaneous sessions keep their icon order across different input orders", () => {
  const next = { starts_at: "2026-12-16T20:00:00Z" };
  const events = [3, 1, 4, 2].map(id => event(id, 100, 200, { next }));
  const view = viewport(events);
  const ids = rows => eventGroups(rows, view)[0].events.map(e => e.id);
  assert.deepEqual(ids(events), ["1", "2", "3", "4"]);
  assert.deepEqual(ids(events), ids([...events].reverse()));
});

test("same shop always stays together, even when its recorded locations are apart", () => {
  const venue = { shop_id: "one", venue_name: "KINKA" };
  const events = [event(1, 80, 100, venue), event(2, 160, 200, venue), event(3, 240, 300, venue)];
  const view = viewport(events);
  const [group] = eventGroups(events, view);
  assert.equal(groupTitle(group.events), "3 events at KINKA");
  assert.equal(separationCamera(group, view), null);
});

test("unlinked venues can share a name without merging different addresses", () => {
  const events = [
    event(1, 100, 100, { venue_name: "Hall", address: "1 Main St" }),
    event(2, 200, 200, { venue_name: " hall ", address: "1 Main St" }),
    event(3, 300, 300, { venue_name: "Hall", address: "2 Main St" }),
  ];
  assert.deepEqual(eventGroups(events, viewport(events)).map(g => g.events.length), [2, 1]);
});

test("a second venue separates from a three-event pill in two zoom levels", () => {
  const shared = { shop_id: "one" };
  const events = [1, 2, 3].map(id => event(id, 100, 200, shared));
  events.push(event(4, 122, 200, { shop_id: "two" }));
  const view = viewport(events);
  const [group] = eventGroups(events, view);
  assert.equal(group.events.length, 4);
  const target = separationCamera(group, view);
  assert.deepEqual(target, { ...view.position, center: group.center, zoom: 17 });
  const closer = { ...view, visible: new Map(events.map(e => [e.id, view.projectAt(e, target.center, target.zoom)])) };
  assert.deepEqual(eventGroups(events, closer).map(g => g.events.length), [3, 1]);
});

test("use one level when it suffices, respect fractional max zoom, and skip futile flights", () => {
  const pair = [event(1, 100, 150), event(2, 140, 150)];
  const view = viewport(pair);
  const [group] = eventGroups(pair, view);
  assert.equal(separationCamera(group, view).zoom, 16);
  assert.equal(separationCamera(group, viewport(pair, 15.9)).zoom, 15.9);
  assert.equal(separationCamera(group, viewport(pair, 15)), null);
  assert.equal(separationCamera(group, view, { top: 0, bottom: 285 }), null);
  const close = [event(1, 100, 100), event(2, 105, 100)];
  assert.equal(separationCamera(eventGroups(close, viewport(close))[0], viewport(close)), null);
});

test("reprojection replaces group membership without carrying offscreen events forward", () => {
  const events = [event(1, 100, 200), event(2, 110, 200), event(3, 270, 200)];
  const view = viewport(events);
  assert.deepEqual(eventGroups(events, view).map(g => g.events.length), [2, 1]);
  view.visible.delete("1");
  view.visible.set("2", { x: 260, y: 200 });
  assert.deepEqual(eventGroups(events, view).map(g => g.events.map(e => e.id)), [["2", "3"]]);
});
