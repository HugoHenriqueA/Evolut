"use client";

import { useEffect, useRef, useState } from "react";
import { Map as LibreMap, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import type { FeatureCollection, LineString, Point } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";
import { evolutMapStyle, routeColors, type MapTheme } from "./map-style";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

type Coordinate = { lat: number; lon: number; segment: number };
type MapUpdate = { theme: MapTheme; points: Coordinate[] };

declare global {
  interface Window {
    evolutMapUpdate?: (data: unknown) => void;
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

export function parseMapUpdate(data: unknown): MapUpdate | null {
  if (!data || typeof data !== "object") return null;
  const value = data as Partial<MapUpdate>;
  if (
    (value.theme !== "light" && value.theme !== "dark") ||
    !Array.isArray(value.points) ||
    value.points.length > 50000
  )
    return null;
  const points = value.points.filter(
    (p) =>
      p &&
      Number.isFinite(p.lat) &&
      Number.isFinite(p.lon) &&
      Number.isFinite(p.segment) &&
      Math.abs(p.lat) <= 85 &&
      Math.abs(p.lon) <= 180,
  );
  return { theme: value.theme, points };
}

function features(points: Coordinate[]): FeatureCollection<LineString | Point> {
  const lines: number[][][] = [];
  let segment: number | undefined;
  let previousLon: number | undefined;
  for (const p of points) {
    if (p.segment !== segment) {
      lines.push([]);
      segment = p.segment;
    }
    const lon =
      previousLon === undefined ? p.lon : p.lon + 360 * Math.round((previousLon - p.lon) / 360);
    lines[lines.length - 1].push([lon, p.lat]);
    previousLon = lon;
  }
  const result: FeatureCollection<LineString | Point> = { type: "FeatureCollection", features: [] };
  for (const coordinates of lines)
    if (coordinates.length > 1) {
      result.features.push({
        type: "Feature",
        properties: { kind: "line" },
        geometry: { type: "LineString", coordinates },
      });
    }
  const first = lines[0]?.[0],
    last = lines.at(-1)?.at(-1);
  for (const [kind, coordinates] of [
    ["start", first],
    ["end", last],
  ] as const) {
    if (coordinates)
      result.features.push({
        type: "Feature",
        properties: { kind },
        geometry: { type: "Point", coordinates },
      });
  }
  return result;
}

export default function MapCanvas() {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LibreMap | null>(null);
  const current = useRef<MapUpdate>({ theme: "dark", points: [] });
  const following = useRef(true);
  const signature = useRef("");
  const [failed, setFailed] = useState(false);

  function updateRoute(fit: boolean) {
    const m = map.current;
    if (!m?.getSource("evolut-route")) return;
    const data = features(current.current.points);
    (m.getSource("evolut-route") as GeoJSONSource).setData(data);
    if (fit && current.current.points.length) {
      const coordinates = data.features.flatMap((f) =>
        f.geometry.type === "LineString" ? f.geometry.coordinates : [f.geometry.coordinates],
      );
      let west = Infinity,
        east = -Infinity,
        south = Infinity,
        north = -Infinity;
      for (const [lon, lat] of coordinates) {
        west = Math.min(west, lon);
        east = Math.max(east, lon);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
      if (Number.isFinite(west))
        m.fitBounds(
          [
            [west, south],
            [east, north],
          ],
          { padding: 42, maxZoom: 17, duration: 0 },
        );
    }
  }

  useEffect(() => {
    if (!container.current) return;
    let m: LibreMap;
    try {
      m = new LibreMap({
        container: container.current,
        style: evolutMapStyle(current.current.theme),
        center: [-47, -15],
        zoom: 3,
        attributionControl: false,
        pitchWithRotate: false,
        dragRotate: false,
        locale: { "NavigationControl.ZoomIn": "Aproximar", "NavigationControl.ZoomOut": "Afastar" },
      });
    } catch {
      setFailed(true);
      window.ReactNativeWebView?.postMessage("evolut-map-error");
      return;
    }
    map.current = m;
    m.addControl(new NavigationControl({ showCompass: false }), "top-right");
    m.on("dragstart", () => {
      following.current = false;
    });
    m.on("zoomstart", (e) => {
      if (e.originalEvent) following.current = false;
    });
    m.on("style.load", () => {
      const colors = routeColors(current.current.theme);
      m.addSource("evolut-route", { type: "geojson", data: features(current.current.points) });
      for (const [id, color, width] of [
        ["route-outline", colors.outline, 8],
        ["route-line", colors.route, 4],
      ] as const) {
        m.addLayer({
          id,
          type: "line",
          source: "evolut-route",
          filter: ["==", ["geometry-type"], "LineString"],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": color, "line-width": width },
        });
      }
      m.addLayer({
        id: "route-points",
        type: "circle",
        source: "evolut-route",
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-radius": 6,
          "circle-color": ["match", ["get", "kind"], "start", colors.route, colors.outline],
          "circle-stroke-color": colors.route,
          "circle-stroke-width": 2,
        },
      });
      updateRoute(following.current);
    });
    const receive = (data: unknown) => {
      const next = parseMapUpdate(data);
      if (!next) return;
      const previousTheme = current.current.theme;
      current.current = next;
      const key = JSON.stringify(next.points);
      const changed = signature.current !== key;
      signature.current = key;
      if (previousTheme !== next.theme) m.setStyle(evolutMapStyle(next.theme), { diff: false });
      else if (changed) updateRoute(following.current);
    };
    window.evolutMapUpdate = receive;
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === window.parent)
        receive(event.data);
    };
    window.addEventListener("message", onMessage);
    if (window.parent !== window)
      window.parent.postMessage({ type: "evolut-map-ready" }, window.location.origin);
    window.ReactNativeWebView?.postMessage("evolut-map-ready");
    return () => {
      delete window.evolutMapUpdate;
      window.removeEventListener("message", onMessage);
      map.current = null;
      m.remove();
    };
  }, []);

  return (
    <main style={{ position: "fixed", inset: 0, background: "#17231c" }}>
      <div
        ref={container}
        style={{ position: "absolute", inset: 0 }}
        aria-label="Mapa do percurso"
      />
      {failed && (
        <p
          style={{
            position: "absolute",
            inset: "30% 10% auto",
            color: "white",
            textAlign: "center",
          }}
        >
          Este aparelho não conseguiu abrir o mapa. Seu percurso continua salvo.
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          following.current = true;
          updateRoute(true);
        }}
        style={{
          position: "absolute",
          top: 78,
          right: 10,
          border: 0,
          borderRadius: 5,
          padding: "7px 9px",
          background: "#fff",
          color: "#173629",
          fontSize: 12,
          cursor: "pointer",
        }}
      >
        Enquadrar
      </button>
      <div
        style={{
          position: "absolute",
          bottom: 0,
          right: 0,
          background: "#ffffffed",
          color: "#244235",
          fontSize: 10,
          padding: "3px 5px",
          borderTopLeftRadius: 5,
        }}
      >
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap
        </a>
        {" · "}
        <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
          OpenFreeMap
        </a>
        {" · "}
        <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">
          OpenMapTiles
        </a>
        {" · "}
        <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer">
          MapTiler
        </a>
        {" · "}
        <a href="/map-style-license.txt" target="_blank" rel="noreferrer">
          Créditos do estilo
        </a>
      </div>
    </main>
  );
}
