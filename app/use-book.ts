import { useCallback, useEffect } from "react";
import { cachedPages } from "../lib/book-cache";
import { visitDateKey } from "../lib/reminders";
import { getSupabase } from "../lib/supabase";
import { useQuery } from "./use-places";

const guest = { count: undefined, today: [] as string[] };

export function useBook(owner: string | undefined, now: number) {
  const day = visitDateKey(now);
  const { value, retry } = useQuery(useCallback(async (signal: AbortSignal) => {
    if (!owner) return guest;
    const db = getSupabase();
    if (!db) return;
    // Count the full book without downloading private answers or artwork.
    const { data, error, count } = await db.from("stamps")
      .select("shop_id,visit_date", { count: "exact" }).eq("user_id", owner)
      .order("visit_date", { ascending: false }).abortSignal(signal);
    const rows = error ? cachedPages(owner) : data;
    if (error && !rows.length) return;
    return { count: count ?? rows.length, today: rows.filter(s => s.visit_date === day).map(s => s.shop_id) };
  }, [owner, day]));

  useEffect(() => {
    window.addEventListener("storage", retry);
    window.addEventListener("stamp-collected", retry);
    return () => {
      window.removeEventListener("storage", retry);
      window.removeEventListener("stamp-collected", retry);
    };
  }, [retry]);

  return { day, summary: value === "error" ? undefined : value };
}
