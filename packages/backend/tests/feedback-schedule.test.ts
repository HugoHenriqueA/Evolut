import test from "node:test";
import assert from "node:assert/strict";
import { feedbackDay as day, feedbackPromptDue } from "../../../apps/web/src/lib/feedback-schedule.ts";

test("waits one day after first use", () => {
  assert.equal(feedbackPromptDue({ first: 0, shown: [], disabled: false }, day - 1), false);
  assert.equal(feedbackPromptDue({ first: 0, shown: [], disabled: false }, day), true);
});
test("limits prompts to one per day and three per rolling week", () => {
  assert.equal(feedbackPromptDue({ first: 0, shown: [day], disabled: false }, day + 1), false);
  assert.equal(feedbackPromptDue({ first: 0, shown: [day, 2 * day, 3 * day], disabled: false }, 4 * day), false);
  assert.equal(feedbackPromptDue({ first: 0, shown: [day, 2 * day, 3 * day], disabled: false }, 8 * day), true);
});
test("respects opt-out", () => {
  assert.equal(feedbackPromptDue({ first: 0, shown: [], disabled: true }, 10 * day), false);
});
