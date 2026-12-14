import { test } from "node:test";
import assert from "node:assert/strict";
import { directionsUrl, mapsSearchUrl } from "../lib/directions.ts";

const point = { lat: 40.75244628, lng: -73.96831269 };
const search = "https://www.google.com/maps/search/?api=1&query=";
const directions = "https://www.google.com/maps/dir/?api=1&destination=";

test("search and Go encode the shop and full address as one value", () => {
  const shop = { ...point, name: "  茶 & Coffee + Co.  ", address: " 45 W 45th St #2, New York, NY " };
  const query = "%E8%8C%B6%20%26%20Coffee%20%2B%20Co.%2C%2045%20W%2045th%20St%20%232%2C%20New%20York%2C%20NY";
  assert.equal(mapsSearchUrl(shop), search + query);
  assert.equal(directionsUrl(shop), directions + query);
});

test("events use their venue for both links, falling back to the title for an unnamed venue", () => {
  const event = { ...point, title: "Free First Fridays", venue_name: "Japan Society", address: "333 E 47th St" };
  const query = encodeURIComponent("Japan Society, 333 E 47th St");
  assert.equal(mapsSearchUrl(event), search + query);
  assert.equal(directionsUrl(event), directions + query);
  assert.equal(directionsUrl({ ...event, venue_name: null }), directions + encodeURIComponent("Free First Fridays, 333 E 47th St"));
});

test("without an address, Go uses precise coordinates and search still uses the name", () => {
  for (const address of [undefined, null, "", "   "]) {
    for (const place of [{ name: "Tea Room" }, { title: "Tasting", venue_name: "Tea Room" }]) {
      const target = { ...point, ...place, address };
      assert.equal(directionsUrl(target), directions + "40.75244628,-73.96831269");
      assert.equal(mapsSearchUrl(target), search + "Tea%20Room");
    }
  }
});
