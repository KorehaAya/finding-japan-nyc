const calendar = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/New_York",
});

export function visitDateKey(now: number) {
  return calendar.format(now);
}

// Store only the New York day and IDs already shown on this device.
const key = "fj:stamp-notices";
export function markReminder(storage: Storage, day: string, id: string) {
  try {
    const previous = JSON.parse(storage.getItem(key) ?? "null");
    const ids: string[] = previous?.day === day && Array.isArray(previous.ids) ? previous.ids : [];
    if (ids.includes(id)) return false;
    storage.setItem(key, JSON.stringify({ day, ids: [...ids, id] }));
    return true;
  } catch {
    // Without a durable record a reminder could repeat every time the map opens.
    return false;
  }
}
