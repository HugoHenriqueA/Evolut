import { describe, expect, test } from "bun:test";
import { matchesSecret, moneyToCents, projectFromReference } from "../convex/businessRules";

describe("central de negócios", () => {
  test("nega acesso sem segredo forte ou com segredo incorreto", () => {
    const token = "a".repeat(32);
    expect(matchesSecret(token, token)).toBe(true);
    expect(matchesSecret(null, token)).toBe(false);
    expect(matchesSecret("b".repeat(32), token)).toBe(false);
    expect(matchesSecret("curto", "curto")).toBe(false);
  });
  test("converte valores monetários com duas casas", () => {
    expect(moneyToCents(14.9)).toBe(1490);
    expect(moneyToCents(0)).toBe(0);
    for (const value of [-1, NaN, Infinity, 1.234, "15", null]) expect(moneyToCents(value)).toBeNull();
  });
  test("aceita somente referências explícitas de projeto", () => {
    expect(projectFromReference("business:evolut:pedido_123")).toBe("evolut");
    expect(projectFromReference("business:outro-app:123")).toBe("outro-app");
    for (const value of [null, "pedido_123", "business:evolut:", "business:../x:123"]) {
      expect(projectFromReference(value)).toBeNull();
    }
  });
});
