import Image from "next/image";
import { IconChevronDown, IconExternalLink } from "@tabler/icons-react";
import { mapsSearchUrl } from "../lib/directions";
import type { MapEvent } from "../lib/events";
import type { Point } from "../lib/map";
import { daysOld, distanceText, schedule, webUrl } from "../lib/visit";
import { HoursIcon, LocationIcon } from "./icons";
import { EventGlyph, eventLabel } from "./places";

const sources = {
  claimed_shop: "Shop confirmed", official: "Official", user_report: "Visitor report", social: "Social post",
};

export function EventDetails({ event, now, position, openShop }: {
  event: MapEvent; now: number; position?: Point; openShop: (id: string) => void;
}) {
  const distance = distanceText(event, position);
  const photo = webUrl(event.photo_url);
  const age = daysOld(event.updated_at, now);
  const source = webUrl(event.source_url) ?? webUrl(event.next.url);
  const series = event.sessions.length > 1;
  const venue = event.venue_name || event.address || "Venue on map";
  const shopId = event.shop_id;

  return <>
    <div className="visit-meta">
      <EventGlyph type={event.event_type} />{eventLabel(event.event_type)}
      {event.is_sample && <b>Sample data</b>}
      <strong>{event.price?.toLowerCase() === "free" ? "Free" : event.price || "Price not listed"}</strong>
    </div>
    <div className="event-info">
      <div className="detail-line">
        <HoursIcon size={19} />
        <div>
          <time dateTime={event.next.starts_at}>{schedule(event.next)}</time>
          {series && <details>
            <summary>Full schedule ({event.sessions.length}) <IconChevronDown /></summary>
            {event.schedule_text && <p>{event.schedule_text}</p>}
            <ol>{event.sessions.map((session, i) => {
              const link = webUrl(session.url);
              return <li key={i}>
                <span>{schedule(session)}{session === event.next && <b> · Next</b>}</span>
                {link && <a href={link} target="_blank" rel="noreferrer" aria-label={`Details for ${schedule(session)}`}>
                  Details <IconExternalLink />
                </a>}
              </li>;
            })}</ol>
          </details>}
        </div>
      </div>
      <div className="detail-line">
        <LocationIcon size={19} />
        <div>
          {shopId ? <button className="venue-link" onClick={() => openShop(shopId)}>{venue}</button>
            : <strong>{venue}</strong>}
          {distance && <span> · {distance}</span>}
          {event.venue_name && event.address && <small>{event.address}</small>}
          <a className="maps-link" href={mapsSearchUrl(event)} target="_blank" rel="noreferrer">
            View on Google Maps <IconExternalLink />
          </a>
        </div>
      </div>
    </div>
    {photo && <Image alt="" unoptimized referrerPolicy="no-referrer" src={photo} width={640} height={320} className="event-photo" />}
    {event.summary && <p className="summary">{event.summary}</p>}
    {event.why_go && <div className="why-event"><h3>Why go</h3><p>{event.why_go}</p></div>}
    <div className="source-line">
      {source && <a href={source} target="_blank" rel="noreferrer">{sources[event.source_level]} source <IconExternalLink /></a>}
      <span>Updated {age} {age === 1 ? "day" : "days"} ago</span>
    </div>
  </>;
}
