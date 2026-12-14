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

export function useLocation() {
  const [position, setPosition] = useState<Point>();
  const [area, setArea] = useState("New York City");
  const [camera, setCamera] = useState<Camera | null>(null);
  const [previous, setPrevious] = useState<MapPosition>();
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  const request = useRef(0);

  const locate = useCallback((manual = true) => {
    const id = ++request.current;
    function finish(point?: Point) {
      if (id !== request.current) return;
      setLocating(false);
      setPosition(point);
      setCamera(local(point ?? midtown));
      setArea(point ? "Near you" : "Midtown");
      setMessage(manual && !point ? "Enable location in your browser to center the map on you." : "");
    }
    if (!navigator.geolocation) return finish();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => finish({ lat: coords.latitude, lng: coords.longitude }),
      () => finish(),
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 2200 },
    );
  }, []);

  useEffect(() => {
    locate(false);
    const invalidate = () => { request.current++; };
    return invalidate;
  }, [locate]);

  function move(area: string, camera: Camera | null) {
    request.current++;
    setPrevious(undefined);
    setLocating(false);
    setMessage("");
    setArea(area);
    setCamera(camera);
  }

  return {
    camera, area, position, message, locating,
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
