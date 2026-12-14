import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Camera, MapPosition, Point } from "../lib/map";

export const city: Camera = {
  bounds: [{ lat: 40.4774, lng: -74.2591 }, { lat: 40.9176, lng: -73.7002 }],
};
const midtown = { lat: 40.7536, lng: -73.982 };
const local = (center: Point): Camera => ({ center, zoom: 15.7, pitch: 50, bearing: -8 });

// Keep the camera stable through time updates and data refreshes so panning
// stays under the visitor's control.
export function useVisitCamera(point: Point | null | undefined, nearby: boolean) {
  const lat = point?.lat, lng = point?.lng;
  return useMemo<Camera | null>(() => {
    if (lat == null || lng == null) return null;
    if (!nearby) return local({ lat, lng });
    // Frame a 1 km radius at NYC's latitude, with room for the pin edges.
    return { bounds: [{ lat: lat - .0105, lng: lng - .013 }, { lat: lat + .0105, lng: lng + .013 }] };
  }, [lat, lng, nearby]);
}

export function useLocation(prime: boolean) {
  const [position, setPosition] = useState<Point>();
  const [area, setArea] = useState("New York City");
  const [camera, setCamera] = useState<Camera | null>(null);
  const [previous, setPrevious] = useState<MapPosition>();
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  const request = useRef(0);

  const locate = useCallback((manual = true, recenter = true) => {
    const id = ++request.current;
    function finish(point?: Point) {
      if (id !== request.current) return;
      setLocating(false);
      setPosition(point);
      if (!recenter) return;
      setCamera(local(point ?? midtown));
      setArea(point ? "Near you" : "Midtown");
      setMessage(manual && !point ? "Enable location in your browser to center the map on you." : "");
    }
    if (!navigator.geolocation || document.hidden) return finish();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => finish({ lat: coords.latitude, lng: coords.longitude }),
      () => finish(),
      // A deliberate recenter must not reuse a reading from before the visitor moved.
      { enableHighAccuracy: false, maximumAge: manual ? 0 : 60000, timeout: 2200 },
    );
  }, []);

  useEffect(() => {
    let permission: PermissionStatus | undefined;
    let stopped = false;
    function refresh() {
      if (document.hidden) return;
      if (permission?.state === "granted") locate(false, false);
      else setPosition(undefined);
    }
    function changed() {
      if (permission?.state !== "granted") {
        request.current++;
        setLocating(false);
        setPosition(undefined);
      }
    }
    // Only a deliberate tap may trigger a permission prompt. No watcher runs
    // in the background, and returning to the tab never moves the camera.
    async function start() {
      const initial = request.current;
      if (prime) locate(true);
      try { permission = await navigator.permissions.query({ name: "geolocation" }); }
      catch { /* Older browsers can still use the explicit location button. */ }
      if (stopped) return;
      if (permission) {
        permission.addEventListener("change", changed);
        document.addEventListener("visibilitychange", refresh);
      }
      if (prime || request.current !== initial) return;
      if (permission?.state === "granted" && !document.hidden) locate(false);
      else {
        setCamera(local(midtown));
        setArea("Midtown");
      }
    }
    void start();
    function invalidate() {
      stopped = true;
      request.current++;
      permission?.removeEventListener("change", changed);
      document.removeEventListener("visibilitychange", refresh);
    }
    return invalidate;
  }, [locate, prime]);

  function move(area: string, camera: Camera | null) {
    request.current++;
    setPrevious(undefined);
    setLocating(false);
    setMessage("");
    setArea(area);
    setCamera(camera);
  }

  return {
    camera, area, position, message, locating, setPosition,
    // Only the initial view and an explicit return to the visitor should auto-fit.
    origin: camera && "center" in camera && !camera.fly ? position ?? camera.center : undefined,
    dismiss: () => setMessage(""),
    locate: () => { setPrevious(undefined); setLocating(true); setMessage(""); locate(); },
    zoomTo: (from: MapPosition, to: MapPosition) => {
      move(area, { ...to, fly: true });
      setPrevious(from);
    },
    zoomOut: previous && (() => move(area, { ...previous, fly: true })),
    showCity: () => move("New York City", { ...city }),
    nearby: () => move(position ? "Near you" : "Midtown", local(position ?? midtown)),
    pan: () => move("New York City", null),
  };
}
