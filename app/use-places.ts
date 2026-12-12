import { useEffect, useState } from "react";
import { expiry, fetchPlaces, type Category, type Place } from "../lib/discovery";

export function usePlaces() {
  const [category, setCategory] = useState<Category | "">("");
  const [places, setPlaces] = useState<Place[] | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const rows = await fetchPlaces(category, signal);
        if (!signal.aborted) setPlaces(rows);
      } catch {
        if (!signal.aborted) setPlaces("error");
      }
    }
    function resume() {
      if (document.visibilityState === "visible") {
        setPlaces(previous => Array.isArray(previous) ? previous.filter(p => expiry(p) > Date.now()) : previous);
        void load();
      }
    }
    void load();
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [category, attempt]);

  useEffect(() => {
    if (!Array.isArray(places) || category || !places.length) return;
    const next = Math.min(...places.map(expiry));
    // Remove a pin when its event ends, even if the map stays open overnight.
    const timer = window.setTimeout(() => {
      setPlaces(places.filter(p => expiry(p) > Date.now()));
    }, Math.min(next - Date.now(), 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [places, category]);

  function select(value: Category | "") {
    setPlaces(null);
    setCategory(value);
    if (value === category) setAttempt(n => n + 1);
  }
  return { category, places, select };
}
