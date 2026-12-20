import test from "node:test";
import assert from "node:assert/strict";
import { appendPoint, distance, elapsed, pauseSession, resumeSession } from "../src/tracking/model.ts";

const session = () => ({
  id: "native-1", owner: "user", kind: "walk", startedAt: 1000, phase: "recording",
  activeSince: 1000, intervals: [], points: [], distance: 0, segment: 0, steps: null, stepsReliable: true,
});
const point = (lat, time, segment = 0) => ({ lat, lon: -46.65, time, segment });

test("GPS ignores inaccurate, stale and out-of-order positions", () => {
  const s = session();
  assert.equal(appendPoint(s, point(-23.5, 1000), 80), s);
  assert.equal(appendPoint(s, point(-23.5, -5000), 5), s);
  const first = appendPoint(s, point(-23.5, 1000), 5);
  assert.equal(appendPoint(first, point(-23.501, 900), 5), first);
  assert.equal(appendPoint(first, point(-23.6, 2000), 5), first);
});
test("pause and resume preserve time and never connect separate routes", () => {
  let s = appendPoint(session(), point(-23.5, 1000), 5);
  s = appendPoint(s, point(-23.5001, 3000), 5);
  assert.ok(s.distance > 10);
  s = pauseSession(s, 4000);
  assert.equal(elapsed(s, 9000), 3000);
  s = resumeSession(s, 10000);
  const before = s.distance;
  s = appendPoint(s, point(-23.51, 10000, 1), 5);
  assert.equal(s.distance, before);
  assert.equal(elapsed(s, 12000), 5000);
});
test("step-only sessions do not store GPS", () => {
  const s = { ...session(), kind: "steps" };
  assert.equal(appendPoint(s, point(-23.5, 1000), 5), s);
});
test("distance handles the antimeridian", () => {
  assert.ok(distance({ lat: 0, lon: 179.999 }, { lat: 0, lon: -179.999 }) < 225);
});
