import { IconChevronDown, IconChevronRight, IconExternalLink, IconRosetteDiscountCheckFilled } from "@tabler/icons-react";
import { mapsSearchUrl } from "../lib/directions";
import type { Shop } from "../lib/discovery";
import type { MapEvent } from "../lib/events";
import type { Point } from "../lib/map";
import { distanceText, fullDate, hoursFor, hoursStale, hoursToday, schedule, traditionPosition, webUrl, week } from "../lib/visit";
import { HoursIcon, InstagramIcon, LocationIcon, WebsiteIcon, shopIcons } from "./icons";
import { EventGlyph, shopLabels } from "./places";

function Hours({ shop, now, website }: { shop: Shop; now: number; website: string | null }) {
  const { hours_weekly, hours_text, hours_checked_at } = shop;
  const today = hoursToday(hours_weekly, now);
  const source = webUrl(shop.hours_source_url) ?? website;
  const weekly = week.map(day => ({ day, label: hoursFor(hours_weekly, day) })).filter(item => item.label);
  const stale = hoursStale(hours_checked_at, now);
  const link = source && <a href={source} target="_blank" rel="noreferrer">Official site</a>;

  if (!hours_text?.trim() && !weekly.length) return <div className="hours missing">
    <HoursIcon size={18} />
    <span>Hours not listed{link && <> · {link}</>} · <a href={mapsSearchUrl(shop)} target="_blank" rel="noreferrer">Google Maps</a></span>
  </div>;

  return <div className="hours">
    <details>
      <summary>
        <HoursIcon size={18} />
        {today ? <>
          <strong className={today.open ? "open" : "closed"}>{today.open ? "Open now" : "Closed now"}</strong>
          {today.label !== "Closed" && <span>{today.label}</span>}
        </> : "View hours"}
        <IconChevronDown />
      </summary>
      {weekly.map(({ day, label }) => <div key={day} className="hours-row"><b>{day}</b>{label}</div>)}
      {hours_text && <p>{hours_text}</p>}
    </details>
    <div className="hours-credit">
      <span>Hours per {source ? <a href={source} target="_blank" rel="noreferrer">official site</a> : "official site"}</span>
      {hours_checked_at && <> · checked {fullDate.format(new Date(hours_checked_at))}</>}
    </div>
    {stale && <strong className="warning">Hours may have changed</strong>}
  </div>;
}

export function ShopDetails({ shop, now, position, events, openEvent, retryEvents }: {
  shop: Shop; now: number; position?: Point; events: MapEvent[] | "error" | undefined;
  openEvent: (id: string) => void; retryEvents: () => void;
}) {
  const Glyph = shopIcons[shop.category];
  const distance = distanceText(shop, position);
  const tradition = traditionPosition(shop);
  const website = webUrl(shop.website);
  const handle = shop.instagram?.replace(/^@/, "");
  const instagram = webUrl(handle) ?? (handle && /^[\w.]+$/.test(handle) ? "https://www.instagram.com/" + handle : null);
  const listed = Array.isArray(events) && events.filter(event => event.shop_id === shop.id);
  return <>
    <div className="visit-meta">
      <Glyph size={20} />{shopLabels[shop.category]}{distance && <span>· {distance}</span>}
      {shop.verified && <b className="verified"><IconRosetteDiscountCheckFilled />Verified</b>}
    </div>
    <div className="detail-line"><LocationIcon size={18} />{shop.address || shop.borough || "Address not listed"}</div>
    <Hours shop={shop} now={now} website={website} />
    {shop.flag_count >= 2 && /closed/i.test(shop.flag_reason ?? "") &&
      <p className="warning">Visitors reported this shop closed. Check before visiting.</p>}
    <div className="shop-links">
      <a className="maps-link" href={mapsSearchUrl(shop)} target="_blank" rel="noreferrer">
        View on Google Maps <IconExternalLink />
      </a>
      {website && (shop.hours_text || shop.hours_weekly || (shop.hours_source_url && shop.hours_source_url !== website)) &&
        <a href={website} target="_blank" rel="noreferrer"><WebsiteIcon size={18} />Official site</a>}
      {instagram && <a href={instagram} target="_blank" rel="noreferrer"><InstagramIcon size={18} />Instagram</a>}
    </div>
    {shop.why_go.length > 0 && <section className="shop-reasons">
      <h3>Why go</h3>
      <ul>{shop.why_go.map(reason => <li key={reason}>{reason}</li>)}</ul>
    </section>}
    {shop.popularity_30d > 0 && <small>{shop.popularity_30d} visitors in the last 30 days</small>}
    {tradition != null && <section>
      <h3>Tradition</h3>
      <div className="spectrum" role="img" aria-label={tradition < .33 ? "Mostly traditional" :
        tradition > .67 ? "Mostly modern or fusion" : "A mix of traditional and modern"}>
        Traditional<div><i style={{ left: tradition * 100 + "%" }} /></div>Modern / fusion
      </div>
    </section>}
    {events === "error" && <button onClick={retryEvents}>Retry upcoming events</button>}
    {listed && listed.length > 0 && <section className="shop-events">
      <h3>Upcoming events</h3>
      {listed.map(event => <button key={event.id} onClick={() => openEvent(event.id)}>
        <EventGlyph type={event.event_type} />
        <span>{event.title}<small>{schedule(event.next)}{event.is_sample && " · Sample data"}</small></span>
        <IconChevronRight />
      </button>)}
    </section>}
  </>;
}
