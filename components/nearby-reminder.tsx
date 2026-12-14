import { useEffect, useEffectEvent, useState } from "react";
import { IconX } from "@tabler/icons-react";
import { fetchShops, type ShopPin } from "../lib/discovery";
import type { Point } from "../lib/map";
import { markReminder } from "../lib/reminders";
import { distanceMeters } from "../lib/visit";
import { StampIcon } from "./icons";

export function NearbyReminder({ position, today, day, open, moved }: {
  position: Point; today: string[]; day: string; open: (shop: ShopPin) => void; moved: (point: Point) => void;
}) {
  const [place, setPlace] = useState<ShopPin>();
  const update = useEffectEvent(({ coords }: GeolocationPosition) => {
    const next = { lat: coords.latitude, lng: coords.longitude };
    // Ignore ordinary GPS drift, and leave the map camera under the visitor's control.
    if (distanceMeters(next, position) >= 25) moved(next);
  });

  // Only on the foreground map, after permission is already granted. This
  // low-accuracy reading is never used to confirm a stamp.
  useEffect(() => {
    let watch: number | undefined;
    let version = 0;
    function stop() {
      version++;
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      watch = undefined;
    }
    async function check() {
      stop();
      const current = version;
      if (document.hidden || !navigator.geolocation?.watchPosition) return;
      try {
        const permission = await navigator.permissions.query({ name: "geolocation" });
        if (permission.state !== "granted" || current !== version || document.hidden) return;
        watch = navigator.geolocation.watchPosition(point => {
          if (current === version && !document.hidden) update(point);
        }, stop, { enableHighAccuracy: false, maximumAge: 60000 });
      } catch { /* The last explicitly allowed position still works. */ }
    }
    void check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pagehide", stop);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pagehide", stop);
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    function hide() {
      if (document.hidden) {
        controller.abort();
        setPlace(undefined);
      }
    }
    if (document.hidden) return;
    document.addEventListener("visibilitychange", hide);
    // Category-free search returns approved places, nearest first.
    fetchShops("", position, signal, 500).then(shops => {
      if (signal.aborted || document.hidden) return;
      const nearest = shops.find(shop => !today.includes(shop.id) && distanceMeters(shop, position) <= 500);
      if (nearest && markReminder(localStorage, day, nearest.id)) setPlace(nearest);
      else setPlace(previous => previous?.id === nearest?.id ? previous : undefined);
    }).catch(() => { /* A failed proximity check must never block browsing. */ });
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [position, day, today]);

  if (!place || today.includes(place.id) || distanceMeters(place, position) > 500) return null;
  return <aside className="stamp-notice" aria-label="Nearby stamp">
    <button onClick={() => open(place)}>
      <i><StampIcon size={23} /></i><span>You’re near {place.name} — collect its stamp</span>
    </button>
    <button aria-label="Dismiss reminder" onClick={() => setPlace(undefined)}><IconX /></button>
  </aside>;
}
