export type RoutePoint = { lat: number; lon: number; time: number; segment: number };
export type MapView = { x: number; y: number; zoom: number };

export function distanceBetween(a: Pick<RoutePoint, "lat" | "lon">, b: Pick<RoutePoint, "lat" | "lon">) {
  const r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function routeDistance(points: RoutePoint[]) {
  return points.slice(1).reduce((sum, point, i) =>
    sum + (point.segment === points[i].segment ? distanceBetween(points[i], point) : 0), 0);
}

export function acceptPoint(previous: RoutePoint | undefined, point: RoutePoint, accuracy: number) {
  if (![point.lat, point.lon, point.time, accuracy].every(Number.isFinite) ||
      Math.abs(point.lat) > 85 || Math.abs(point.lon) > 180 || accuracy <= 0 || accuracy > 50) return false;
  if (!previous || previous.segment !== point.segment) return true;
  const elapsed = (point.time - previous.time) / 1000;
  if (elapsed <= 0) return false;
  const distance = distanceBetween(previous, point);
  return distance >= Math.max(3, Math.min(accuracy * .35, 12)) && distance / elapsed <= 15;
}

export class StepDetector {
  private baseline: number | null = null;
  private smooth = 0;
  private peak: number | null = null;
  private lastStep = -Infinity;

  sample(magnitude: number, time: number) {
    if (!Number.isFinite(magnitude) || !Number.isFinite(time)) return false;
    if (this.baseline === null) { this.baseline = magnitude; return false; }
    this.baseline += .08 * (magnitude - this.baseline);
    this.smooth += .5 * ((magnitude - this.baseline) - this.smooth);
    if (this.smooth > .8) this.peak = Math.max(this.peak ?? 0, this.smooth);
    if (this.peak !== null && this.smooth < this.peak - .85) {
      this.peak = null;
      if (time - this.lastStep < 280) return false;
      this.lastStep = time;
      return true;
    }
    return false;
  }
}

export function project(point: Pick<RoutePoint, "lat" | "lon">, zoom: number) {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin(Math.max(-85, Math.min(85, point.lat)) * Math.PI / 180);
  return { x: (point.lon + 180) / 360 * size, y: (.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

export function nearX(x: number, reference: number, world: number) {
  return x + Math.round((reference - x) / world) * world;
}

export function fitRoute(points: RoutePoint[], width: number, height: number): MapView | null {
  if (!points.length || width <= 0 || height <= 0) return null;
  for (let zoom = 19; zoom >= 3; zoom--) {
    const world = 256 * 2 ** zoom;
    const origin = project(points[0], zoom);
    const pixels = points.map(p => { const q = project(p, zoom); return { x: nearX(q.x, origin.x, world), y: q.y }; });
    const xs = pixels.map(p => p.x), ys = pixels.map(p => p.y);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    if ((right - left <= width - 56 && bottom - top <= height - 56) || zoom === 3)
      return { x: (left + right) / 2, y: (top + bottom) / 2, zoom };
  }
  return null;
}

export function formatDuration(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
