import type { Point } from "./map";

type Destination = Point & { address?: string | null } & (
  { name: string } | { venue_name: string | null; title: string }
);

function placeQuery(place: Destination) {
  const name = "name" in place ? place.name : place.venue_name?.trim() || place.title;
  return encodeURIComponent([name.trim(), place.address?.trim()].filter(Boolean).join(", "));
}

export function mapsSearchUrl(place: Destination) {
  return `https://www.google.com/maps/search/?api=1&query=${placeQuery(place)}`;
}

export function directionsUrl(place: Destination) {
  const destination = place.address?.trim() ? placeQuery(place) : `${place.lat},${place.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
