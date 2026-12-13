import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Map as GLMap, Marker, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Camera, MapMarker, MapViewProps, Viewport } from ".";
import { washiStyle } from "./style";

const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";
// Turbopack fingerprints the module worker separately from the MapLibre chunk.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

function move(map: GLMap, camera: Camera, duration: number) {
  if ("bounds" in camera) {
    map.fitBounds(camera.bounds, { padding: 28, pitch: 0, bearing: 0, linear: true, duration });
  } else {
    map.easeTo({ bearing: 0, ...camera, duration });
  }
}

function Pin({ map, marker }: { map: GLMap; marker: MapMarker }) {
  const [element] = useState(() => {
    const node = document.createElement("div");
    node.style.display = "grid";
    // Only the target within a marker should catch taps. Multiple markers
    // can share the same coordinate, with their buttons spread out around it.
    node.style.pointerEvents = "none";
    return node;
  });
  const { lat, lng } = marker;
  useEffect(() => {
    const pin = new Marker({ element }).setLngLat({ lat, lng }).addTo(map);
    return () => { pin.remove(); };
  }, [element, map, lat, lng]);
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
      onVisibleChange({ width: clientWidth, height: clientHeight, visible });
    }
    const update = () => report(map);
    update();
    map.on("moveend", update);
    map.on("resize", update);
    return () => {
      map.off("moveend", update);
      map.off("resize", update);
    };
  }, [map, candidates, onVisibleChange]);

  return <>
    <div ref={container} style={{ position: "absolute", inset: 0 }} aria-label="Interactive map" />
    {map && markers.map(marker => <Pin key={marker.id} map={map} marker={marker} />)}
  </>;
}
