import type { MapEvent } from "../events";
import type { MapPosition, Point, ScreenPoint, Viewport } from ".";

export type EventGroup = { center: Point; events: MapEvent[] };
export type PinArea = { top: number; bottom: number };
type Pin = ScreenPoint & { events: MapEvent[] };
const target = 44;
const chipWidth = 62;

export function inPinArea(pixel: ScreenPoint, width: number, area: PinArea) {
  const half = target / 2;
  return pixel.x >= half && pixel.x <= width - half &&
    pixel.y >= area.top && pixel.y <= area.bottom - half;
}

function sameVenue(a: MapEvent, b: MapEvent) {
  if (a.shop_id && b.shop_id) return a.shop_id === b.shop_id;
  const name = a.venue_name?.trim().toLowerCase();
  if (!name || name !== b.venue_name?.trim().toLowerCase()) return false;
  // Branches of a chain can share a name.
  return !a.address || !b.address || a.address.trim().toLowerCase() === b.address.trim().toLowerCase();
}

export function groupTitle(events: MapEvent[]) {
  const first = events[0];
  const venue = events.find(event => event.venue_name)?.venue_name;
  return venue && events.every(event => sameVenue(first, event))
    ? `${events.length} events at ${venue}` : `${events.length} events nearby`;
}

// The face is at least a 44 px target. Wider pills occupy 68 or 100 px.
// Keep adjacent date chips and the face directly below a chip clear too.
function faceWidth(pin: Pin) {
  return pin.events.length === 1 ? target : pin.events.length === 2 ? 68 : 100;
}

function overlaps(a: Pin, b: Pin) {
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
  if (dy < target && dx < (faceWidth(a) + faceWidth(b)) / 2) return true;
  if (dy < 24 && dx < chipWidth) return true;
  const lower = a.y > b.y ? a : b;
  return dy > 3 && dy < 71 && dx < (faceWidth(lower) + chipWidth) / 2;
}

// Check the original icon positions as well as the new pill, so a chain of
// overlapping neighbours stays together even when its centre moves.
function connected(a: Pin, b: Pin, pixels: Map<string, ScreenPoint>) {
  return overlaps(a, b) || a.events.some(first => b.events.some(second => {
    const p = pixels.get(first.id)!, q = pixels.get(second.id)!;
    return sameVenue(first, second) || (Math.abs(p.x - q.x) < target && Math.abs(p.y - q.y) < target);
  }));
}

function cluster(events: MapEvent[], pixels: Map<string, ScreenPoint>) {
  const pins: Pin[] = [];
  for (const event of events) {
    const pixel = pixels.get(event.id);
    if (!pixel) continue;
    const pin = { x: pixel.x, y: pixel.y, events: [event] };
    // The adaptive window caps this loop at 20 events. Recheck after
    // each merge because the face can grow from one icon to three.
    while (true) {
      const index = pins.findIndex(other => connected(pin, other, pixels));
      if (index < 0) break;
      const [other] = pins.splice(index, 1);
      const weight = other.events.length / (pin.events.length + other.events.length);
      pin.x += (other.x - pin.x) * weight;
      pin.y += (other.y - pin.y) * weight;
      pin.events.push(...other.events);
    }
    pins.push(pin);
  }
  return pins;
}

// A tie must keep the same leading icon (and focus target) when the sheet opens.
export function sessionOrder(a: MapEvent, b: MapEvent) {
  return Date.parse(a.next.starts_at) - Date.parse(b.next.starts_at) || a.id.localeCompare(b.id);
}

export function eventGroups(events: MapEvent[], view: Viewport): EventGroup[] {
  return cluster(events, view.visible).map(pin => ({
    center: pin.events.length === 1 ? pin.events[0] : view.pointAt(pin),
    events: pin.events.sort(sessionOrder),
  }));
}

export function separationCamera(group: EventGroup, view: Viewport,
  area = { top: 0, bottom: view.height }): MapPosition | null {
  const { center, events } = group;
  if (events.every(event => sameVenue(events[0], event))) return null;
  // Prefer the smallest step that separates the most venues. Don't fly any
  // member behind the sheet or out of the viewport.
  let best: MapPosition | null = null;
  let count = 1;
  for (const step of [1, 2]) {
    const zoom = Math.min(view.position.zoom + step, view.maxZoom);
    if (zoom <= view.position.zoom) break;
    const pixels = new Map(events.map(event => [event.id, view.projectAt(event, center, zoom)]));
    const pins = cluster(events, pixels);
    if (pins.length > count && [...pixels.values()].every(p => inPinArea(p, view.width, area))) {
      best = { ...view.position, zoom, center };
      count = pins.length;
    }
    if (zoom === view.maxZoom || count === events.length) break;
  }
  return best;
}
