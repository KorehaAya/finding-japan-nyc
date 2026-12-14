"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

export type Point = { lat: number; lng: number };
export type MapPosition = { center: Point; zoom: number; pitch: number; bearing: number };
export type Camera = { bounds: [Point, Point]; padding?: { top: number; bottom: number; left: number; right: number }; maxZoom?: number; pitch?: number }
  | (MapPosition & { fly?: boolean });
export type MapMarker = Point & { id: string; content: ReactNode };
export type ScreenPoint = { x: number; y: number };
export type Viewport = {
  width: number;
  height: number;
  visible: Map<string, ScreenPoint>;
  position: MapPosition;
  maxZoom: number;
  pointAt: (pixel: ScreenPoint) => Point;
  // Preview a recentered zoom with the current pitch and bearing.
  projectAt: (point: Point, center: Point, zoom: number) => ScreenPoint;
};
export type MapLayers = { buildings: boolean };

export type MapViewProps = {
  initialCamera: Camera;
  // A new camera requests a move. Gestures stay in control between requests.
  camera: Camera | null;
  candidates: (Point & { id: string })[];
  markers: MapMarker[];
  layers: MapLayers;
  onVisibleChange: (view: Viewport) => void;
  onUserMove: () => void;
  onStatus: (status: "ready" | "error") => void;
};

export const MapView = dynamic<MapViewProps>(() => import("./maplibre"), { ssr: false });

export function MapAttribution() {
  return <div className="map-credit">
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
    {" · "}
    <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a>
  </div>;
}
