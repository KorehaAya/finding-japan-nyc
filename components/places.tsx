import { IconCalendarEvent, IconChevronRight, IconX } from "@tabler/icons-react";
import type { Place, ShopPin } from "../lib/discovery";
import type { EventType } from "../lib/events";
import type { MapMarker, Point, Viewport } from "../lib/map";
import { distanceText, schedule } from "../lib/visit";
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

export function EventGlyph({ type, size = 21 }: { type: EventType; size?: number }) {
  if (type === "other") return <IconCalendarEvent aria-hidden="true" style={{ width: size, height: size }} />;
  const Glyph = eventIcons[type];
  return <Glyph size={size} />;
}

export function selectedShop(shop: ShopPin): MapMarker {
  const Glyph = shopIcons[shop.category];
  return {
    id: shop.id, lat: shop.lat, lng: shop.lng,
    content: <div className="shop-focus" role="img" aria-label={shop.name}>
      <span><Glyph size={25} /></span><b>{shop.name}</b>
    </div>,
  };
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
