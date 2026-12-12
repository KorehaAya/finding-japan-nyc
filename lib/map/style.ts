import type { StyleSpecification } from "maplibre-gl";

// Keep Liberty's sources, sprites, zoom stops and street widths.
export function washiStyle(style: StyleSpecification) {
  style.light = { anchor: "viewport", position: [1.15, 205, 40], intensity: 0.24 };
  for (const layer of style.layers) {
    const id = layer.id;
    const source = "source-layer" in layer ? layer["source-layer"] : "";
    switch (layer.type) {
      case "background":
        layer.paint = { ...layer.paint, "background-color": "#f7efdc" };
        break;
      case "fill": {
        const green = /park|grass|wood|cemetery|pitch|wetland/.test(id);
        const color = source === "water" ? "#bad6d7" : green ? "#aec397"
          : source === "building" ? "#e5dac3" : "#f4ebd9";
        layer.paint = { ...layer.paint, "fill-color": color, "fill-outline-color": color };
        break;
      }
      case "line": {
        const color = source === "waterway" ? "#9ebfc4" : source === "park" ? "#91a683"
          : source === "boundary" ? "#928a7e" : /rail|casing/.test(id) ? "#ab9c86"
          : /motorway|primary/.test(id) ? "#f5e0ba" : "#fffdf4";
        layer.paint = { ...layer.paint, "line-color": color };
        break;
      }
      case "fill-extrusion":
        if (source === "building") {
          layer.paint = {
            ...layer.paint,
            "fill-extrusion-color": "#ede3cc",
            "fill-extrusion-opacity": 0.92,
          };
          if (id === "building-3d") {
            // Compress the vertical scale together so Midtown's streets stay legible.
            layer.paint["fill-extrusion-base"] = ["*", 0.48, ["get", "render_min_height"]];
            layer.paint["fill-extrusion-height"] = ["*", 0.48, ["get", "render_height"]];
            layer.paint["fill-extrusion-color"] = [
              "interpolate", ["linear"], ["get", "render_height"],
              0, "#f1e3c9", 60, "#ebdfc5", 110, "#d0dcd8", 160, "#efe1ce", 230, "#c0d0cd",
            ];
          }
        }
        break;
      case "symbol":
        // Reserve pin shapes and labels for the app's own results.
        if (source === "poi" || /shield|one_way/.test(id)) {
          layer.layout = { ...layer.layout, visibility: "none" };
        } else {
          if (source === "transportation_name") {
            layer.layout = { ...layer.layout, "text-pitch-alignment": "viewport" };
          }
          layer.paint = {
            ...layer.paint, "text-color": source?.includes("water") ? "#416371" : "#4a473f",
            "text-halo-color": "#fffaf0", "text-halo-width": 1.5,
          };
        }
        break;
    }
  }
  return style;
}
