import { useCallback, useEffect, useRef, useState } from "react";
import type { Camera, Point } from "../lib/map";

export const city: Camera = {
  bounds: [{ lat: 40.4774, lng: -74.2591 }, { lat: 40.9176, lng: -73.7002 }],
};
const midtown = { lat: 40.7536, lng: -73.982 };
const local = (center: Point): Camera => ({ center, zoom: 15.7, pitch: 50, bearing: -8 });

export function useLocation() {
  const [position, setPosition] = useState<Point>();
  const [area, setArea] = useState("New York City");
  const [camera, setCamera] = useState<Camera | null>(null);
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
    setLocating(false);
    setMessage("");
    setArea(area);
    setCamera(camera);
  }

  return {
    camera, area, position, message, locating,
    dismiss: () => setMessage(""),
    locate: () => { setLocating(true); setMessage(""); locate(); },
    showCity: () => move("New York City", { ...city }),
    nearby: () => move(position ? "Near you" : "Midtown", local(position ?? midtown)),
    pan: () => move("New York City", null),
    focus: (point: Point) => move("New York City", local(point)),
  };
}
