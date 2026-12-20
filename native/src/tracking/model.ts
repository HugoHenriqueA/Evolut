export type Kind = "walk" | "run" | "steps";
export type Point = { lat: number; lon: number; time: number; segment: number };
export type Interval = { start: number; end: number };
export type Session = {
  id: string;
  owner: string;
  kind: Kind;
  startedAt: number;
  phase: "recording" | "paused" | "review";
  activeSince: number | null;
  intervals: Interval[];
  points: Point[];
  distance: number;
  segment: number;
  steps: number | null;
  stepsReliable: boolean;
  healthConnectSteps?: boolean;
};

export function distance(a: Point, b: Point): number {
  const rad = (n: number) => n * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function appendPoint(s: Session, p: Point, accuracy: number | null): Session {
  if (s.phase !== "recording" || s.kind === "steps" || !Number.isFinite(p.lat) ||
      !Number.isFinite(p.lon) || Math.abs(p.lat) > 85 || Math.abs(p.lon) > 180 ||
      !Number.isFinite(p.time) || p.time < (s.activeSince ?? s.startedAt) - 5000 ||
      (accuracy !== null && (!Number.isFinite(accuracy) || accuracy > 40 || accuracy < 0))) return s;
  const prev = s.points.at(-1);
  const d = prev && prev.segment === p.segment ? distance(prev, p) : 0;
  if (prev && (p.time <= prev.time || (prev.segment === p.segment &&
      (d < 3 || d / ((p.time - prev.time) / 1000) > 12)))) return s;
  let points = [...s.points, p];
  if (points.length > 1500) {
    points = points.filter((point, i) => i === 0 || i === points.length - 1 ||
      point.segment !== points[i - 1].segment || i % 2 === 0);
  }
  return { ...s, points, distance: s.distance + d };
}

export function elapsed(s: Session, now: number): number {
  return s.intervals.reduce((sum, i) => sum + Math.max(0, i.end - i.start), 0) +
    (s.activeSince === null ? 0 : Math.max(0, now - s.activeSince));
}

export function pauseSession(s: Session, now: number): Session {
  if (s.phase !== "recording" || s.activeSince === null) return s;
  return { ...s, phase: "paused", activeSince: null,
    intervals: [...s.intervals, { start: s.activeSince, end: Math.max(now, s.activeSince) }] };
}

export function resumeSession(s: Session, now: number): Session {
  if (s.phase !== "paused") return s;
  return { ...s, phase: "recording", activeSince: now, segment: s.segment + 1 };
}
