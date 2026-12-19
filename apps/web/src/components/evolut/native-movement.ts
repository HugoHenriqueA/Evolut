import type { RoutePoint } from "./movement-math";

type NativeMessage = { type: "ready"; owner: string } |
  { type: "start"; owner: string; kind: "walk" | "run" | "steps" } |
  { type: "ack"; owner: string; id: string };
export type NativeResult = {
  id: string; owner: string; kind: "walk" | "run" | "steps"; startedAt: number;
  seconds: number; steps: number | null; distance: number; points: RoutePoint[];
};
declare global {
  interface Window {
    __EVOLUT_NATIVE__?: boolean;
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}
export function nativePost(message: NativeMessage): boolean {
  if (typeof window === "undefined" || !window.__EVOLUT_NATIVE__ || !window.ReactNativeWebView) return false;
  window.ReactNativeWebView.postMessage(JSON.stringify(message));
  return true;
}
export function isNativeResult(value: unknown, owner: string): value is NativeResult {
  if (!value || typeof value !== "object") return false;
  const r = value as NativeResult;
  return r.owner === owner && typeof r.id === "string" && /^native-[a-zA-Z0-9_-]+$/.test(r.id) &&
    ["walk", "run", "steps"].includes(r.kind) && Number.isFinite(r.startedAt) &&
    Number.isFinite(r.seconds) && r.seconds >= 0 && Number.isFinite(r.distance) && r.distance >= 0 &&
    (r.steps === null || (Number.isInteger(r.steps) && r.steps >= 0)) &&
    Array.isArray(r.points) && r.points.length <= 1500 &&
    r.points.every(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) &&
      Number.isFinite(p.time) && Number.isInteger(p.segment));
}
