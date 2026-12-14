import { useCallback, useState } from "react";
import { eventMarker } from "../components/event-pins";
import { eventsInView, type MapEvent } from "../lib/events";
import type { MapPosition, Point, Viewport } from "../lib/map";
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

export function useEventPins({ events, view, area, now, unavailable, pick, zoomTo }: {
  events: MapEvent[];
  view?: Viewport;
  area: PinArea;
  now: number;
  unavailable: boolean;
  pick: (event: MapEvent) => void;
  zoomTo: (from: MapPosition, to: MapPosition) => void;
}) {
  const [selection, setSelection] = useState<Selection>();
  const visible = eventsInView(events.filter(event => {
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

  return { active, clear, close, markers, visible };
}
