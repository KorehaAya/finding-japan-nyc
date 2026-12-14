import { useCallback, useMemo, useState } from "react";
import { eventMarker } from "../components/event-pins";
import { eventsInView, eventsNear, type MapEvent } from "../lib/events";
import type { Camera, MapPosition, Point, Viewport } from "../lib/map";
import { distanceMeters } from "../lib/visit";
import {
  eventGroups, inPinArea, separationCamera, sessionOrder, type EventGroup, type PinArea,
} from "../lib/map/event-groups";

type Selection = { ids: string[]; center: Point; camera: MapPosition };

// The overlay already tracks the safe area between the map header and footer.
// Measure on resize, never on each frame of a map gesture.
export function usePinArea() {
  const [area, setArea] = useState({ top: 0, bottom: Infinity });
  const overlay = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setArea({ top: element.offsetTop, bottom: element.offsetTop + element.offsetHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [area, overlay] as const;
}

function useEventCamera(focus: ReturnType<typeof eventsNear> | undefined, origin: Point | undefined,
  view: Viewport | undefined, area: PinArea) {
  const points: Point[] = focus?.events.length ? [...focus.events] : [];
  // Include the visitor locally. A distant visitor could otherwise shrink NYC to a dot.
  if (points.length && origin && !focus?.fallback) points.push(origin);
  const lat = points.map(p => p.lat), lng = points.map(p => p.lng);
  const south = Math.min(...lat), north = Math.max(...lat), west = Math.min(...lng), east = Math.max(...lng);
  const width = view?.width, height = view?.height;
  const { top, bottom } = area;
  // Depend on bounds, not the viewport object reported every animation frame.
  return useMemo<Camera | null>(() => {
    if (!width || !height || !Number.isFinite(south) || !Number.isFinite(bottom)) return null;
    const sidebar = width >= 940 && height > 600;
    const side = Math.max(56, width * .18);
    const compact = bottom - top < 180;
    return {
      bounds: [{ lat: south - .00005, lng: west - .00005 }, { lat: north + .00005, lng: east + .00005 }],
      maxZoom: 15.7, pitch: sidebar ? 0 : 50,
      // Leave room for the reminder, group pills, date chips and attribution.
      padding: {
        top: Math.min(top + (compact ? 0 : 26), height * .60),
        bottom: Math.min(height - bottom + (compact ? 18 : 50), height * .38),
        left: sidebar ? 516 : side, right: sidebar ? 56 : side,
      },
    };
  }, [south, north, west, east, width, height, top, bottom]);
}

export function useEventPins({ events, origin, view, area, now, unavailable, pick, zoomTo }: {
  events: MapEvent[];
  origin?: Point;
  view?: Viewport;
  area: PinArea;
  now: number;
  unavailable: boolean;
  pick: (event: MapEvent) => void;
  zoomTo: (from: MapPosition, to: MapPosition) => void;
}) {
  const [selection, setSelection] = useState<Selection>();
  const focus = useMemo(() => origin && eventsNear(events, now, event => distanceMeters(origin, event)),
    [events, now, origin]);
  const camera = useEventCamera(focus, origin, view, area);
  const visible = focus?.events ?? eventsInView(events.filter(event => {
    if (unavailable) return true; // Keep List usable without WebGL.
    const point = view?.visible.get(event.id);
    return view && point && inPinArea(point, view.width, area);
  }), now);

  // Keep membership stable as the sheet resizes the map. Read the latest
  // sessions by ID so expired or withdrawn events still drop out of the list.
  const rows = selection ? events.filter(event => selection.ids.includes(event.id)).sort(sessionOrder) : [];
  const active = selection && rows.length > 1
    ? { center: selection.center, events: rows, camera: selection.camera } : null;

  function clear() {
    setSelection(undefined);
  }

  function close() {
    clear();
    document.getElementById("pin-" + rows[0].id)?.focus({ preventScroll: true });
  }

  function tap(group: EventGroup) {
    if (!view) return;
    clear();
    if (group.events.length === 1) return pick(group.events[0]);
    const closer = separationCamera(group, view, area);
    if (closer) return zoomTo(view.position, closer);
    setSelection({
      ids: group.events.map(event => event.id), center: group.center,
      camera: { ...view.position, center: group.center },
    });
  }

  function markers() {
    if (!view) return [];
    const pins = eventGroups(visible, view)
      .filter(group => !active || !group.events.some(event => rows.includes(event)))
      .map(group => eventMarker(group, now, false, tap));
    if (active) pins.push(eventMarker(active, now, true, close));
    return pins;
  }

  return { active, clear, close, markers, visible, camera, nearest: focus?.fallback };
}
