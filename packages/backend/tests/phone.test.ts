import test from "node:test";
import assert from "node:assert/strict";
import { normalizePhone } from "../convex/phone.ts";

test("normalizes Brazilian numbers with DDD", () => {
  assert.equal(normalizePhone("(11) 99999-1234"), "+5511999991234");
  assert.equal(normalizePhone("21 3333-4444"), "+552133334444");
});
test("preserves international numbers with explicit country code", () => {
  assert.equal(normalizePhone("+55 11 99999-1234"), "+5511999991234");
  assert.equal(normalizePhone("+1 202 555 0123"), "+12025550123");
});
test("rejects invalid and incomplete values", () => {
  for (const value of ["", "123", "abc", "11+999991234", "++12345678", "+000000000", "+1234567890123456", "1199999ABCD"]) {
    assert.equal(normalizePhone(value), null, value);
  }
});
