import type { StyleSpecification } from "maplibre-gl";
import baseStyle from "./map-base-style.json";

export type MapTheme = "light" | "dark";

const palettes = {
  light: {
    land: "#f0f4ed",
    park: "#d5e7c9",
    water: "#c4dce0",
    building: "#d9e2d5",
    road: "#ffffff",
    casing: "#c3d2c2",
    major: "#e5edcf",
    line: "#819487",
    label: "#304639",
    halo: "#f5f8f1",
    route: "#287349",
    outline: "#ffffff",
  },
  dark: {
    land: "#17231c",
    park: "#263c29",
    water: "#1d3540",
    building: "#29382e",
    road: "#48584b",
    casing: "#233028",
    major: "#65734a",
    line: "#65786b",
    label: "#d3dfd1",
    halo: "#1b281f",
    route: "#b8f23d",
    outline: "#132217",
  },
} as const;

// Adapt the OpenFreeMap Positron style while preserving its data sources and layout.
export function evolutMapStyle(theme: MapTheme): StyleSpecification {
  const style = structuredClone(baseStyle) as unknown as StyleSpecification;
  const p = palettes[theme];
  for (const layer of style.layers) {
    const id = layer.id;
    const paint = ((layer as unknown as { paint?: Record<string, unknown> }).paint ??= {});
    if (layer.type === "background") paint["background-color"] = p.land;
    if (layer.type === "fill") {
      paint["fill-color"] = id.includes("water")
        ? p.water
        : /park|wood|grass|forest/.test(id)
          ? p.park
          : id.includes("building")
            ? p.building
            : p.land;
      paint["fill-outline-color"] = id.includes("building") ? p.building : paint["fill-color"];
    }
    if (layer.type === "line") {
      paint["line-color"] = id.includes("water")
        ? p.water
        : id.includes("casing")
          ? p.casing
          : /motorway|major/.test(id)
            ? p.major
            : /highway|road|aeroway/.test(id)
              ? p.road
              : p.line;
    }
    if (layer.type === "symbol" && layer.layout && "text-field" in layer.layout) {
      paint["text-color"] = p.label;
      paint["text-halo-color"] = p.halo;
      paint["text-halo-width"] = 1.4;
    }
  }
  return style;
}

export function routeColors(theme: MapTheme) {
  return { route: palettes[theme].route, outline: palettes[theme].outline };
}
