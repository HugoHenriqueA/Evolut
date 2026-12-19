"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { LocateFixed, Minus, Plus, Route } from "lucide-react";
import { fitRoute, nearX, project, type MapView, type RoutePoint } from "./movement-math";

export default function RouteMap({ points }: { points: RoutePoint[] }) {
  const container = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; view: MapView } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 280 });
  const [override, setOverride] = useState<MapView | null>(null);
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const fitted = useMemo(() => fitRoute(points, size.width, size.height), [points, size]);
  const view = override ?? fitted;
  const drawing = useMemo(() => {
    if (!view) return null;
    const world = 256 * 2 ** view.zoom;
    const left = view.x - size.width / 2, top = view.y - size.height / 2;
    const tiles: Array<{ x: number; y: number; col: number; row: number }> = [];
    const count = 2 ** view.zoom;
    for (let x = Math.floor(left / 256); x <= Math.floor((left + size.width) / 256); x++) {
      for (let y = Math.floor(top / 256); y <= Math.floor((top + size.height) / 256); y++) {
        if (y >= 0 && y < count) tiles.push({ x: x * 256 - left, y: y * 256 - top, col: ((x % count) + count) % count, row: y });
      }
    }
    const segments: Array<Array<{ x: number; y: number }>> = [];
    let segment = -1;
    for (const p of points) {
      if (p.segment !== segment) { segments.push([]); segment = p.segment; }
      const q = project(p, view.zoom);
      segments[segments.length - 1].push({ x: nearX(q.x, view.x, world) - left, y: q.y - top });
    }
    return { tiles, segments };
  }, [points, size, view]);
  function zoom(delta: number) {
    if (!view) return;
    const next = Math.max(3, Math.min(19, view.zoom + delta));
    const scale = 2 ** (next - view.zoom);
    setOverride({ x: view.x * scale, y: view.y * scale, zoom: next });
  }
  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!view || (e.target as HTMLElement).closest("button, a")) return;
    drag.current = { x: e.clientX, y: e.clientY, view };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const d = drag.current;
    setOverride({ ...d.view, x: d.view.x - (e.clientX - d.x), y: Math.max(0, Math.min(256 * 2 ** d.view.zoom, d.view.y - (e.clientY - d.y))) });
  }
  const first = drawing?.segments[0]?.[0];
  const last = drawing?.segments.at(-1)?.at(-1);
  return (
    <div ref={container} className={`ev-route-map ${points.length ? "has-route" : ""}`}
      onPointerDown={pointerDown} onPointerMove={pointerMove}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      {!points.length && <div className="ev-map-empty"><Route size={28} /><strong>Seu percurso aparecerá aqui</strong><span>Inicie uma caminhada ou corrida com GPS.</span></div>}
      {view && drawing && <>
        {drawing.tiles.map(tile => <img key={`${tile.x}:${tile.y}`} alt="" draggable={false}
          src={`https://tile.openstreetmap.org/${view.zoom}/${tile.col}/${tile.row}.png`}
          style={{ position: "absolute", left: tile.x, top: tile.y, width: 256, height: 256, maxWidth: "none" }} />)}
        <svg className="ev-route-overlay" viewBox={`0 0 ${size.width} ${size.height}`} aria-label="Traçado do percurso" role="img">
          {drawing.segments.map((segment, i) => <polyline key={i} points={segment.map(p => `${p.x},${p.y}`).join(" ")}
            fill="none" stroke="#173629" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />)}
          {drawing.segments.map((segment, i) => <polyline key={i} points={segment.map(p => `${p.x},${p.y}`).join(" ")}
            fill="none" stroke="#c2f445" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />)}
          {first && <circle cx={first.x} cy={first.y} r="6" fill="#c2f445" stroke="#173629" strokeWidth="2" />}
          {last && <circle cx={last.x} cy={last.y} r="6" fill="#fff" stroke="#173629" strokeWidth="2" />}
        </svg>
        <div className="ev-map-controls">
          <button type="button" aria-label="Aproximar mapa" onClick={() => zoom(1)}><Plus size={18} /></button>
          <button type="button" aria-label="Afastar mapa" onClick={() => zoom(-1)}><Minus size={18} /></button>
          <button type="button" aria-label="Enquadrar percurso" onClick={() => setOverride(null)}><LocateFixed size={18} /></button>
        </div>
        <a className="ev-map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
      </>}
    </div>
  );
}
