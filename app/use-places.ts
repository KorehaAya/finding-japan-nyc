import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchEvents, fetchShop, fetchShops, type Category } from "../lib/discovery";
import { sessionEnd, upcoming } from "../lib/events";

// Key the result by the request, so a late response can't replace another sheet.
export function useQuery<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [result, setResult] = useState<{ load: typeof load; value: T | "error" }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let controller: AbortController;
    async function run() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const value = await load(signal);
        if (!signal.aborted) setResult({ load, value });
      } catch {
        if (!signal.aborted) setResult({ load, value: "error" });
      }
    }
    function resume() {
      if (document.visibilityState === "visible") void run();
    }
    void run();
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [load, attempt]);
  return {
    value: result?.load === load ? result.value : undefined,
    retry: useCallback(() => { setResult(undefined); setAttempt(n => n + 1); }, []),
  };
}

export function usePlaces(category: Category | "", shopId: string | null, nearbyId: string | null) {
  const [now, setNow] = useState(Date.now);
  const { value: series, retry: retryEvents } = useQuery(fetchEvents);
  const events = useMemo(() => Array.isArray(series) ? upcoming(series, now) : series, [series, now]);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const ends = Array.isArray(events) ? events.map(e => sessionEnd(e.next)) : [];
    // Advance a series as soon as a session ends. Also update opening hours and dates.
    const delay = Math.min(60_000 - now % 60_000, Math.min(...ends) - now);
    const timer = window.setTimeout(tick, Math.max(0, now + delay - Date.now()));
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [events, now]);

  const venue = Array.isArray(events) ? events.find(e => e.id === nearbyId) : undefined;
  const lat = venue?.lat, lng = venue?.lng;
  const shops = useQuery(useCallback((signal: AbortSignal) => {
    const point = lat != null && lng != null ? { lat, lng } : null;
    return fetchShops(nearbyId ? "" : category, point, signal);
  }, [lat, lng, nearbyId, category]));
  const shop = useQuery(useCallback((signal: AbortSignal) =>
    shopId ? fetchShop(shopId, signal) : Promise.resolve(null), [shopId]));

  return { now, events, retryEvents, shop, shops, venue };
}
