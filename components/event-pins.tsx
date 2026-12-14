import { useEffect, useRef } from "react";
import { IconChevronRight, IconX } from "@tabler/icons-react";
import { widened, type MapEvent } from "../lib/events";
import type { MapMarker } from "../lib/map";
import { groupTitle, type EventGroup } from "../lib/map/event-groups";
import { shortDate, visitDate } from "../lib/visit";
import { EventGlyph } from "./places";

const startTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", hour: "numeric", minute: "2-digit",
});

function eventTime(event: MapEvent) {
  const date = new Date(event.next.starts_at);
  return visitDate.format(date) + " · " + startTime.format(date).replace(":00", "");
}

export function eventMarker(group: EventGroup, now: number, selected: boolean,
  tap?: (group: EventGroup) => void): MapMarker {
  const { events, center } = group;
  const first = events[0];
  const shown = events.length > 3 ? events.slice(0, 2) : events;
  const extra = events.length - shown.length;
  const date = shortDate.format(new Date(first.next.starts_at));
  const title = events.length > 1 ? groupTitle(events) : first.title;
  const sample = events.some(event => event.is_sample);
  const label = `${title}, ${date}${sample ? ", Sample data" : ""}`;
  const art = <>
    <span className="pin-face" aria-hidden="true">
      <span className="event-pill">
        {shown.map(event => <span key={event.id} data-later={widened(event, now)}>
          <EventGlyph type={event.event_type} size={selected ? 24 : 22} />
        </span>)}
        {extra > 0 && <b>+{extra}</b>}
      </span>
    </span>
    <span className="pin-date">{date}</span>
    {sample && <small>Sample data</small>}
  </>;
  return {
    id: first.id, lat: center.lat, lng: center.lng,
    content: <div className="event-pin" data-later={widened(first, now)} data-selected={selected}>
      {tap ? <button type="button" id={"pin-" + first.id} aria-label={label} title={title}
        aria-pressed={selected} onClick={() => tap(group)}>{art}</button>
        : <span role="img" aria-label={label}>{art}</span>}
    </div>,
  };
}

export function EventGroupSheet({ events, pick, close }: {
  events: MapEvent[]; pick: (event: MapEvent) => void; close: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  return <section className="event-group" aria-labelledby="group-title">
    <div className="sheet-heading">
      <h1 ref={heading} tabIndex={-1} id="group-title">{groupTitle(events)}</h1>
      <button aria-label="Close list" onClick={close}><IconX /></button>
    </div>
    <div className="event-rows">
      {events.map(event => <button key={event.id} onClick={() => pick(event)}>
        <i><EventGlyph type={event.event_type} size={24} /></i>
        <span>
          <strong>{event.title}</strong>
          <time dateTime={event.next.starts_at}>{eventTime(event)}</time>
          <small>{event.venue_name || event.address || "Venue on map"}{event.is_sample && " · Sample data"}</small>
        </span>
        <IconChevronRight />
      </button>)}
    </div>
  </section>;
}
