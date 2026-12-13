import { IconCalendarEvent, IconChevronRight, IconX } from "@tabler/icons-react";
import type { Place, ShopPin } from "../lib/discovery";
import { widened, type EventType } from "../lib/events";
import type { MapMarker, Point, Viewport } from "../lib/map";
import { distanceText, schedule, shortDate } from "../lib/visit";
import { MapPin, eventIcons, shopIcons, type ShopKey } from "./icons";

export const shopLabels: Record<ShopKey, string> = {
  grocery: "Grocery", stationery: "Stationery", books_manga: "Books & manga",
  anime_games: "Anime & games", home_goods: "Home goods", japanese_brand: "Japanese brand",
  cafe_tea: "Café & tea", bakery_sweets: "Bakery & sweets", culture_spot: "Cultural spot", other: "Other",
};

export function eventLabel(type: EventType) {
  if (type === "other") return "Event";
  return type[0].toUpperCase() + type.slice(1).replaceAll("_", " ");
}

export function EventGlyph({ type }: { type: EventType }) {
  if (type === "other") return <IconCalendarEvent />;
  const Glyph = eventIcons[type];
  return <Glyph size={21} />;
}

function PinArt({ place, active, light }: { place: Place; active: boolean; light: boolean }) {
  if ("category" in place) return <MapPin kind="shop" name={place.category} selected={active} />;
  if (place.event_type !== "other" && (!light || active)) {
    return <MapPin kind="event" name={place.event_type} selected={active} />;
  }
  return <span className="pin-art"><EventGlyph type={place.event_type} /></span>;
}

// Shops are dense enough that separating every pin would obscure whole blocks.
// Tapping a count gives access to every member, even at identical coordinates.
export function shopMarkers(shops: ShopPin[], view: Viewport, pick: (shop: ShopPin) => void,
  showGroup: (shops: ShopPin[]) => void): MapMarker[] {
  const groups: { x: number; y: number; items: ShopPin[] }[] = [];
  for (const shop of shops) {
    const point = view.visible.get(shop.id);
    if (!point) continue;
    const group = groups.find(({ x, y }) => Math.abs(x - point.x) < 44 && Math.abs(y - point.y) < 44);
    if (group) group.items.push(shop);
    else groups.push({ ...point, items: [shop] });
  }
  return groups.map(({ items }) => {
    const [shop] = items;
    const multiple = items.length > 1;
    const label = multiple ? `Show ${items.length} shops near ${shop.name}` : shop.name;
    return {
      id: shop.id, lat: shop.lat, lng: shop.lng,
      content: <div className="shop-pin">
        <button aria-label={label} title={label} onClick={() => multiple ? showGroup(items) : pick(shop)}>
          {multiple ? <span className="shop-count">{items.length}</span> :
            <MapPin kind="shop" name={shop.category} />}
        </button>
      </div>,
    };
  });
}

// Keep simultaneous events at one address independently tappable. The leader
// points back to the venue while the geographic marker stays at its real coordinates.
function offsets(places: Place[], view: Viewport) {
  const used: { x: number; y: number }[] = [];
  return places.map(place => {
    const origin = view.visible.get(place.id);
    if (!origin) return { x: 0, y: 0 };
    const width = 58;
    const height = 68;
    for (let radius = 0; radius <= 6; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (const dx of [Math.abs(dy) - radius, radius - Math.abs(dy)]) {
          const x = Math.max(width / 2, Math.min(view.width - width / 2, origin.x + dx * width));
          const y = Math.max(92, Math.min(view.height - 136, origin.y + dy * height));
          if (used.some(p => Math.abs(p.x - x) < width - 1 && Math.abs(p.y - y) < height - 1)) continue;
          used.push({ x, y });
          return { x: Math.round(x - origin.x), y: Math.round(y - origin.y) };
        }
      }
    }
    return { x: 0, y: 0 };
  });
}

export function placeMarkers(places: Place[], view: Viewport, now: number, active: boolean,
  pick: (place: Place) => void): MapMarker[] {
  const shifts = active ? [] : offsets(places, view);
  return places.map((place, i) => {
    const { x, y } = shifts[i] ?? { x: 0, y: 0 };
    const event = "next" in place;
    const title = event ? place.title : place.name;
    const light = event && widened(place, now);
    const sample = event && place.is_sample;
    const dates = light || (event && places.some(other =>
      other !== place && other.lat === place.lat && other.lng === place.lng));
    const caption = !active && event && !dates && !x && !y && places.length === 1;
    const label = event ? title + " · " + schedule(place.next) + (sample ? " · Sample data" : "") : title;
    const art = <PinArt place={place} active={active} light={light} />;
    return {
      id: place.id, lat: place.lat, lng: place.lng,
      content: <div className={event ? "event-pin" : "shop-pin"} data-light={light} data-active={active}>
        {!!(x || y) && <i aria-hidden="true" style={{ width: Math.hypot(x, y), transform: `rotate(${Math.atan2(y, x)}rad)` }} />}
        {active ? <span role="img" aria-label={label}>{art}</span> :
          <button aria-label={label} title={title} style={{ transform: `translate(${x}px, ${y}px)` }}
            onClick={() => pick(place)}>
            {art}
            {(dates || caption || sample) && <span className={dates ? "pin-caption date" : "pin-caption"}>
              {dates ? shortDate.format(new Date(place.next.starts_at)) : caption ? title : ""}
              {sample && <small>Sample data</small>}
            </span>}
          </button>}
      </div>,
    };
  });
}

export function PlaceList({ places, position, pick, closeGroup }: {
  places: Place[]; position?: Point; pick: (item: Place) => void; closeGroup?: () => void;
}) {
  return <div className="place-list map-card">
    {closeGroup ? <div className="sheet-heading">
      <h2>{places.length} shops here</h2>
      <button aria-label="Close group" onClick={closeGroup}><IconX /></button>
    </div> : <h2>{"next" in places[0] ? "Upcoming events" : "Places in view"}</h2>}
    {places.map(place => {
      const event = "next" in place;
      const Glyph = !event && shopIcons[place.category];
      const distance = distanceText(place, position);
      return <button key={place.id} onClick={() => pick(place)}>
        {event ? <EventGlyph type={place.event_type} /> : Glyph && <Glyph size={22} />}
        <span><strong>{event ? place.title : place.name}</strong>
          <small>{event ? schedule(place.next) : shopLabels[place.category]}
            {distance && ` · ${distance}`}{event && place.is_sample && " · Sample data"}</small>
        </span>
        <IconChevronRight />
      </button>;
    })}
  </div>;
}
