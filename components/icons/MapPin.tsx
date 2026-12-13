import sprite from "../../public/icons/sprite.json";
import type { EventKey, ShopKey } from "./glyphs";

export type MapPinProps = (
  | { kind: "shop"; name: ShopKey }
  | { kind: "event"; name: EventKey }
) & { selected?: boolean; title?: string };

// Use the actual MapLibre assets for DOM markers and the specimen sheet.
// A parent button supplies the accessible name when the pin is interactive.
export function MapPin({ kind, name, selected, title }: MapPinProps) {
  const id = kind === "shop" ? `pin-shop-${name}` as const : `pin-event-${name}` as const;
  const key: keyof typeof sprite = selected ? `${id}-selected` : id;
  const { x, y, width, height } = sprite[key];
  return (
    <span
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={!title || undefined}
      style={{
        display: "inline-block", width, height,
        backgroundImage: 'image-set(url("/icons/sprite.png") 1x, url("/icons/sprite@2x.png") 2x)',
        backgroundPosition: `-${x}px -${y}px`,
      }}
    />
  );
}
