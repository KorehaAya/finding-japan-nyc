import type { Point } from "./map";
import type { Tables } from "./database.types";

const zone = "America/New_York";
const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: zone, ...options });

export const shortDate = formatter({ month: "short", day: "numeric" });
export const visitDate = formatter({ weekday: "short", month: "short", day: "numeric" });
export const fullDate = formatter({ month: "short", day: "numeric", year: "numeric" });
const time = formatter({ hour: "numeric", minute: "2-digit" });

export function schedule({ starts_at, ends_at }: { starts_at: string; ends_at: string | null }) {
  const start = new Date(starts_at);
  const end = ends_at ? new Date(ends_at) : null;
  const differentDay = end && fullDate.format(start) !== fullDate.format(end);
  return visitDate.format(start) + " · " + time.format(start) +
    (end ? " – " + (differentDay ? shortDate.format(end) + " " : "") + time.format(end) : "") + " ET";
}

const calendar = formatter({ year: "numeric", month: "numeric", day: "numeric" });
function nyDay(date: Date) {
  const [month, day, year] = calendar.format(date).split("/").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function daysOld(value: string, now: number) {
  return Math.max(0, (nyDay(new Date(now)) - nyDay(new Date(value))) / 86_400_000);
}

export function hoursStale(checked: string | null, now: number) {
  return checked != null && now - Date.parse(checked) > 90 * 86_400_000;
}

export function distanceMeters(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function distanceText(a: Point, b?: Point) {
  if (!b) return null;
  const miles = distanceMeters(a, b) / 1609.344;
  return miles < 0.05 ? "< 0.1 mi" : miles.toFixed(1) + " mi";
}

const weekday = formatter({ weekday: "short" });
const clock = formatter({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
type Weekly = Tables<"shops">["hours_weekly"];

function minutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

function clockLabel(value: number) {
  const hour = Math.floor(value / 60) % 24;
  const part = value % 60;
  return `${hour % 12 || 12}${part ? ":" + String(part).padStart(2, "0") : ""} ${hour < 12 ? "AM" : "PM"}`;
}

function intervals(weekly: Weekly, day: string) {
  if (!weekly || typeof weekly !== "object" || Array.isArray(weekly)) return;
  const hours = weekly[day.toLowerCase()];
  if (!Array.isArray(hours)) return;
  const slots = [];
  for (const slot of hours) {
    if (!Array.isArray(slot) || slot.length !== 2) return;
    const [a, b] = slot;
    if (typeof a !== "string" || typeof b !== "string" ||
      ![a, b].every(t => /^(?:[01]?\d|2[0-3]):[0-5]\d$|^24:00$/.test(t))) return;
    const start = minutes(a), end = minutes(b);
    slots.push({ start, end: end <= start ? end + 1440 : end });
  }
  return slots;
}

export function hoursFor(weekly: Weekly, day: string) {
  const slots = intervals(weekly, day);
  if (!slots) return null;
  return slots.map(({ start, end }) => end - start === 1440 ? "24 hours" :
    clockLabel(start) + " – " + clockLabel(end)).join(", ") || "Closed";
}

export function hoursToday(weekly: Weekly, now: number) {
  const today = weekday.format(now);
  const slots = intervals(weekly, today);
  if (!slots) return null;
  const previous = intervals(weekly, week[(week.indexOf(today) + 6) % 7]);
  const minute = minutes(clock.format(now));
  const overnight = previous?.find(slot => slot.end > minute + 1440);
  const open = !!overnight || slots.some(slot => slot.start <= minute && minute < slot.end);
  const label = overnight ? "Until " + clockLabel(overnight.end) : hoursFor(weekly, today);
  return { open, label };
}

export function traditionPosition(shop: Pick<Tables<"shops">, "tradition_admin" | "tradition_votes" | "tradition">) {
  return shop.tradition_admin ?? (shop.tradition_votes >= 3 ? shop.tradition : null);
}

export function webUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
