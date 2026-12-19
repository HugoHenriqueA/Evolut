import test from "node:test";
import assert from "node:assert/strict";
import { acceptPoint, distanceBetween, fitRoute, formatDuration, nearX, routeDistance, StepDetector } from "../src/components/evolut/movement-math.ts";

const point = (lat, lon, time, segment = 0) => ({ lat, lon, time, segment });
test("distância e segmentos não conectam pausas", () => {
  const a = point(0, 0, 1000), b = point(0, .001, 11000), c = point(1, 1, 12000, 1);
  assert.ok(distanceBetween(a, b) > 110 && distanceBetween(a, b) < 112);
  assert.equal(routeDistance([a, b, c]), distanceBetween(a, b));
});
test("GPS rejeita precisão ruim, saltos e tempo inválido", () => {
  const a = point(-23, -46, 1000);
  assert.equal(acceptPoint(undefined, a, 70), false);
  assert.equal(acceptPoint(a, point(-23.1, -46, 2000), 5), false);
  assert.equal(acceptPoint(a, point(-23.0001, -46, 1000), 5), false);
  assert.equal(acceptPoint(a, point(-23.0001, -46, 3000), 5), true);
  assert.equal(acceptPoint(a, point(-24, -46, 3000, 1), 5), true);
});
test("sensor estima passos periódicos e ignora repouso", () => {
  const still = new StepDetector(), moving = new StepDetector();
  let count = 0;
  for (let i = 1; i < 100; i++) {
    assert.equal(still.sample(9.8, i * 100), false);
    if (moving.sample(9.8 + 3 * Math.sin(i * Math.PI / 3), i * 100)) count++;
  }
  assert.ok(count >= 10 && count <= 17, `contagem: ${count}`);
});
test("mapa enquadra pontos e trata antimeridiano", () => {
  assert.equal(fitRoute([], 300, 250), null);
  const view = fitRoute([point(0, 179.99, 1), point(0, -179.99, 2)], 320, 260);
  assert.ok(view && view.zoom > 8);
  assert.equal(nearX(1, 255, 256), 257);
  assert.equal(formatDuration(3661), "01:01:01");
});
