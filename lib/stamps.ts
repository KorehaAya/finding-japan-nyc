import type { Database, Enums, Tables } from "./database.types";

type Snapshot = {
  series: "community" | "shop";
  shop_name: string;
  category: Enums<"shop_category">;
  seed: number;
  motif_path: string | null;
  design_path: string | null;
};

export type Stamp = Pick<Tables<"stamps">, "id" | "shop_id" | "visit_date" | "collected_at" |
  "open_status" | "like_level" | "tradition_vote" | "found" | "find_item"> & { design_snapshot: Snapshot };
export type Answers = Omit<Database["public"]["Functions"]["answer_stamp"]["Args"], "p_stamp_id">;

export const likes = ["Meh", "A little", "It was fine", "Liked it", "Loved it"];
export const traditions = ["Traditional", "Mostly traditional", "A mix of both", "Mostly modern", "Modern / fusion"];
export const statusLabels = { open: "Open", closed: "Closed", moved: "Moved" };
export const foundLabels = { yes: "Yes", no: "No", browsing: "Just browsing" };

export function visitPosition(geo: Geolocation) {
  return new Promise<GeolocationCoordinates>((resolve, reject) =>
    geo.getCurrentPosition(position => resolve(position.coords), reject,
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }));
}

// visit_date already represents a New York day. Never shift it into the device's time zone.
const date = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
export function visitDay(day: string) {
  return date.format(new Date(day + "T00:00:00Z"));
}

export function readStamp(value: unknown, owner: string): Stamp {
  if (!value || typeof value !== "object") throw new Error("Missing stamp");
  const row = value as Stamp & { user_id?: string };
  const design = row.design_snapshot;
  if ((row.user_id && row.user_id !== owner) || !row.id || !row.shop_id || !design?.shop_name ||
      !Number.isFinite(Date.parse(row.collected_at)) || !Number.isFinite(Date.parse(row.visit_date))) {
    throw new Error("Invalid stamp");
  }
  // Project the response onto book fields only. Never persist location or raw function responses.
  const { id, shop_id, collected_at, visit_date, open_status, like_level, tradition_vote, found, find_item } = row;
  const { series, shop_name, category, seed, motif_path, design_path } = design;
  return {
    id, shop_id, collected_at, visit_date, open_status, like_level, tradition_vote, found, find_item,
    design_snapshot: { series, shop_name, category, seed: Number.isFinite(seed) ? seed : 0, motif_path, design_path },
  };
}

export function newestFirst(pages: Stamp[]) {
  return [...pages].sort((a, b) => Date.parse(b.collected_at) - Date.parse(a.collected_at) || b.id.localeCompare(a.id));
}

export function answerArgs(id: string, choices: Answers) {
  const { p_like_level, p_tradition_vote, p_open_status, p_found } = choices;
  if (!p_like_level && !p_tradition_vote && !p_open_status && !p_found) return null;
  return {
    p_stamp_id: id,
    ...(p_like_level && { p_like_level }),
    ...(p_tradition_vote && { p_tradition_vote }),
    ...(p_open_status && { p_open_status }),
    ...(p_found && { p_found }),
  };
}

export function bookPage(stamp: Stamp) {
  return `/book#${encodeURIComponent(stamp.id)}`;
}
