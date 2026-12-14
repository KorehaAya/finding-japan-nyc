import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Map as GLMap, Marker, MercatorCoordinate, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Camera, MapMarker, MapViewProps, Viewport } from ".";
import { washiStyle } from "./style";

const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";
// Turbopack fingerprints the module worker separately from the MapLibre chunk.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

function move(map: GLMap, camera: Camera, duration: number) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) duration = 0;
  if ("bounds" in camera) {
    // A newly rendered results sheet can resize the canvas before its observer fires.
    if (camera.padding) {
      map.resize();
      const { top, bottom, left, right } = camera.padding;
      const { clientHeight, clientWidth } = map.getContainer();
      // Ignore a stale frame while the view reports its new size.
      if (top + bottom >= clientHeight || left + right >= clientWidth) return;
    }
    map.fitBounds(camera.bounds, { padding: camera.padding ?? 28, maxZoom: camera.maxZoom ?? map.getMaxZoom(),
      pitch: camera.pitch ?? 0, bearing: 0, linear: true, duration });
  } else {
    const { fly, ...position } = camera;
    if (!duration) map.jumpTo(position);
    else if (fly) map.flyTo({ ...position, duration });
    else map.easeTo({ ...position, duration });
  }
}

function Pin({ map, marker }: { map: GLMap; marker: MapMarker }) {
  const [{ element, pin }] = useState(() => {
    const node = document.createElement("div");
    node.style.display = "grid";
    // Only interactive buttons should catch taps over the map.
    node.style.pointerEvents = "none";
    return { element: node, pin: new Marker({ element: node }) };
  });
  const { lat, lng } = marker;
  // Moving a group's centre must not detach its button or lose keyboard focus.
  useEffect(() => {
    pin.setLngLat({ lat, lng });
  }, [pin, lat, lng]);
  useEffect(() => {
    pin.addTo(map);
    return () => { pin.remove(); };
  }, [map, pin]);
  return createPortal(marker.content, element);
}

export default function MapLibreView({
  initialCamera, camera, candidates, markers, layers, onVisibleChange, onUserMove, onStatus,
}: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<GLMap>();
  const status = useEffectEvent(onStatus);
  const userMove = useEffectEvent(onUserMove);

  useEffect(() => {
    let instance: GLMap;
    try {
      instance = new GLMap({
        container: container.current!,
        canvasContextAttributes: { antialias: true },
        style: styleUrl,
        transformStyle: (_, style) => washiStyle(style),
        attributionControl: false, // MapAttribution is always expanded outside the canvas.
        renderWorldCopies: false,
      });
    } catch {
      status("error");
      return;
    }
    move(instance, initialCamera, 0);
    let ready = false;
    instance.once("style.load", () => {
      ready = true;
      setMap(instance);
      status("ready");
    });
    instance.on("error", () => {
      if (!ready) status("error");
    });
    instance.on("movestart", event => {
      if (event.originalEvent) userMove();
    });
    return () => instance.remove();
  }, [initialCamera]);

  useEffect(() => {
    if (map && camera) move(map, camera, 650);
  }, [map, camera]);

  useEffect(() => {
    if (!map) return;
    for (const layer of map.getStyle().layers) {
      if (layer.type === "fill-extrusion" && layer["source-layer"] === "building") {
        map.setLayoutProperty(layer.id, "visibility", layers.buildings ? "visible" : "none");
      }
    }
  }, [map, layers.buildings]);

  useEffect(() => {
    if (!map) return;
    function report(view: GLMap) {
      // A tilted viewport is a trapezoid. Its geographic bounding box overcounts.
      const { clientWidth, clientHeight } = view.getContainer();
      // Project all candidates, including types currently outside their date windows.
      const visible: Viewport["visible"] = new Map();
      for (const point of candidates) {
        const { x, y } = view.project(point);
        if (x >= 0 && x <= clientWidth && y >= 0 && y <= clientHeight) {
          visible.set(point.id, { x, y });
        }
      }
      const center = view.getCenter(), zoom = view.getZoom();
      const origin = MercatorCoordinate.fromLngLat(center);
      onVisibleChange({
        width: clientWidth, height: clientHeight, visible,
        position: { center, zoom, pitch: view.getPitch(), bearing: view.getBearing() },
        maxZoom: view.getMaxZoom(),
        pointAt: ({ x, y }) => view.unproject([x, y]),
        projectAt(point, target, targetZoom) {
          // Scale ground coordinates before applying perspective. Multiplying
          // screen distances alone would misjudge pins near the horizon.
          const p = MercatorCoordinate.fromLngLat(point);
          const t = MercatorCoordinate.fromLngLat(target);
          const scale = 2 ** (targetZoom - zoom);
          const projected = new MercatorCoordinate(
            origin.x + (p.x - t.x) * scale, origin.y + (p.y - t.y) * scale,
          );
          return view.project(projected.toLngLat());
        },
      });
    }
    const update = () => report(map);
    update();
    map.on("move", update);
    map.on("moveend", update);
    map.on("resize", update);
    return () => {
      map.off("move", update);
      map.off("moveend", update);
      map.off("resize", update);
    };
  }, [map, candidates, onVisibleChange]);

  return <>
    <div ref={container} style={{ position: "absolute", inset: 0 }} aria-label="Interactive map" />
    {map && markers.map(marker => <Pin key={marker.id} map={map} marker={marker} />)}
  </>;
}
