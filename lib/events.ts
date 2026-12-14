import type { Tables } from "./database.types";
import type { EventKey } from "../components/icons";

export type EventType = EventKey | "other";
export type EventRow = Pick<Tables<"events">,
  "id" | "lat" | "lng" | "title" | "summary" | "why_go" | "starts_at" | "ends_at" |
  "last_ends_at" | "occurrences" | "schedule_text" | "venue_name" | "shop_id" |
  "address" | "price" | "photo_url" | "source_url" | "source_level" | "updated_at" |
  "is_sample" | "status"
> & { event_type: string | null };

type Session = { starts_at: string; ends_at: string | null; url?: string | null };
export type EventSeries = Omit<EventRow, "occurrences" | "event_type"> & {
  sessions: Session[];
  event_type: EventType;
};
export type MapEvent = EventSeries & { next: Session };
export const day = 86_400_000;

export function sessionsFor(row: EventRow): Session[] {
  const sessions: Session[] = [];
  if (Array.isArray(row.occurrences)) {
    for (const item of row.occurrences) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const { starts_at, ends_at, url } = item;
      if (typeof starts_at !== "string" || !Number.isFinite(Date.parse(starts_at))) continue;
      sessions.push({
        starts_at,
        ends_at: typeof ends_at === "string" ? ends_at : null,
        url: typeof url === "string" ? url : null,
      });
    }
  }
  if (!sessions.length) sessions.push({ starts_at: row.starts_at, ends_at: row.ends_at });
  return sessions.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
}

export function sessionEnd(session: Session) {
  return Date.parse(session.ends_at ?? session.starts_at);
}

export function upcoming(series: EventSeries[], now: number): MapEvent[] {
  return series.flatMap(event => {
    const next = event.sessions.find(session => sessionEnd(session) > now);
    return next && event.status === "approved" ? [{ ...event, next }] : [];
  }).sort((a, b) => Date.parse(a.next.starts_at) - Date.parse(b.next.starts_at));
}

const horizonDays = 90;
const windows = [7, 30, horizonDays];

// Use the full set of approved, upcoming sessions before applying screen limits.
// A busy type elsewhere in NYC must not hide a later event close to the visitor.
export function eventsNear(events: MapEvent[], now: number, metersAway: (event: MapEvent) => number) {
  const horizon = now + horizonDays * day;
  const eligible = events.filter(event => Date.parse(event.next.starts_at) <= horizon)
    .map(event => ({ event, meters: metersAway(event) }));
  const nearby = eligible.filter(item => item.meters <= 3000);
  const fallback = !nearby.length && eligible.length > 0;
  const selected = fallback ? eligible.sort((a, b) => a.meters - b.meters).slice(0, 3) : nearby;
  // Restore chronological order before choosing each type's window.
  const ids = new Set(selected.map(item => item.event.id));
  return { events: eventsInView(events.filter(event => ids.has(event.id)), now), fallback };
}

// Input is chronological and already restricted to this area. Give each type
// its earliest pin before filling spare slots so busy types can't crowd out rare ones.
export function eventsInView(events: MapEvent[], now: number) {
  const groups = new Map<EventType, MapEvent[]>();
  for (const event of events) {
    const group = groups.get(event.event_type) ?? [];
    group.push(event);
    groups.set(event.event_type, group);
  }
  const first: MapEvent[] = [];
  const rest: MapEvent[] = [];
  for (const group of groups.values()) {
    const days = windows.find(n => Date.parse(group[0].next.starts_at) <= now + n * day);
    if (!days) continue;
    const within = group.filter(event => Date.parse(event.next.starts_at) <= now + days * day);
    first.push(within[0]);
    rest.push(...within.slice(1, days === 7 ? 20 : 3));
  }
  const order = (a: MapEvent, b: MapEvent) => Date.parse(a.next.starts_at) - Date.parse(b.next.starts_at);
  return [...first, ...rest.sort(order)].slice(0, 20).sort(order);
}

export function widened(event: MapEvent, now: number) {
  return Date.parse(event.next.starts_at) > now + 7 * day;
}
