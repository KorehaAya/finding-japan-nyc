import Image from "next/image";
import { IconCalendarEvent, IconChevronRight, IconExternalLink, IconMapPinFilled, IconX } from "@tabler/icons-react";
import fireworks from "../docs/design/assets/fireworks.png";
import torii from "../docs/design/assets/torii.png";
import market from "../docs/design/assets/market.png";
import type { MapEvent, Place } from "../lib/discovery";

const art = { fireworks, torii, market, other: null };
const sourceNames = {
  claimed_shop: "Shop confirmed", official: "Official", user_report: "Visitor report", social: "Social post",
};
const date = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", month: "short", day: "numeric",
});
const time = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", hour: "numeric", minute: "2-digit",
});

function schedule(event: MapEvent) {
  const start = new Date(event.starts_at);
  return `${date.format(start)} · ${time.format(start)} ET`;
}

function Glyph({ place }: { place: Place }) {
  if (!("icon" in place)) return <IconMapPinFilled />;
  const src = art[place.icon];
  return src ? <Image src={src} alt="" width={30} height={30} unoptimized /> : <IconCalendarEvent />;
}

export function PlacePin({ place, active, pick }: {
  place: Place; active: boolean; pick: () => void;
}) {
  const event = "starts_at" in place;
  return <button className={event ? "event-pin" : "shop-pin"} aria-pressed={active}
    aria-label={event ? `${place.title} · ${schedule(place)}${place.is_sample ? " · Sample data" : ""}` : place.title}
    onClick={pick}>
    <span className="pin-art"><Glyph place={place} /></span>
    {(event || active) && <span className="pin-caption">
      <span>{place.title}</span>
      {event && place.is_sample && <small>Sample data</small>}
    </span>}
  </button>;
}

export function PlaceList({ places, pick }: { places: Place[]; pick: (item: Place) => void }) {
  return <div className="place-list map-card">
    <h2>{"starts_at" in places[0] ? "Upcoming events" : "Places in view"}</h2>
    {places.map(place => <button key={place.id} onClick={() => pick(place)}>
      <Glyph place={place} />
      <span><strong>{place.title}</strong>
        {"starts_at" in place && <small>{schedule(place)}{place.is_sample && " · Sample data"}</small>}
      </span>
      <IconChevronRight />
    </button>)}
  </div>;
}

export function PlaceDetails({ place, close }: { place: Place; close: () => void }) {
  return <article className="place-details map-card" aria-live="polite">
    <button className="close" aria-label="Close details" onClick={close}><IconX /></button>
    <h2>{place.title}</h2>
    {"starts_at" in place ? <>
      {place.is_sample && <strong>Sample data</strong>}
      <p><time dateTime={place.starts_at}>{schedule(place)}</time>{place.venue_name && ` · ${place.venue_name}`}</p>
      <p>{place.why_go || place.summary}</p>
      <div className="source-line">
        {/^https?:\/\//i.test(place.source_url) && <a href={place.source_url} target="_blank" rel="noreferrer">
          {sourceNames[place.source_level]} <IconExternalLink />
        </a>}
        <span>Updated {date.format(new Date(place.updated_at))}</span>
      </div>
    </> : <p>{place.reasons.join(" · ")}</p>}
  </article>;
}
