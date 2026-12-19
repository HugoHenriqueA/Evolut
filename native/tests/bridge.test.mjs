import test from "node:test";
import assert from "node:assert/strict";
import { isNativeResult, nativePost } from "../../apps/web/src/components/evolut/native-movement.ts";

const result = { id: "native-123", owner: "a", kind: "walk", startedAt: 1000,
  seconds: 30, steps: 20, distance: 50, points: [{ lat: -23, lon: -46, time: 1000, segment: 0 }] };
test("native results are restricted to the signed-in owner and valid payloads", () => {
  assert.equal(isNativeResult(result, "a"), true);
  assert.equal(isNativeResult(result, "b"), false);
  assert.equal(isNativeResult({ ...result, points: [{ lat: NaN }] }, "a"), false);
  assert.equal(isNativeResult({ ...result, steps: -1 }, "a"), false);
  assert.equal(isNativeResult({ ...result, points: Array(1501).fill(result.points[0]) }, "a"), false);
});
test("browser uses native bridge only when explicitly enabled", () => {
  const messages = [];
  globalThis.window = { ReactNativeWebView: { postMessage: m => messages.push(JSON.parse(m)) } };
  assert.equal(nativePost({ type: "ready", owner: "a" }), false);
  window.__EVOLUT_NATIVE__ = true;
  assert.equal(nativePost({ type: "start", owner: "a", kind: "walk" }), true);
  assert.deepEqual(messages, [{ type: "start", owner: "a", kind: "walk" }]);
  delete globalThis.window;
});
