export const feedbackDay = 86400000;
export type PromptState = { first: number; shown: number[]; disabled: boolean };

export function feedbackPromptDue(state: PromptState, now: number) {
  const recent = state.shown.filter(t => Number.isFinite(t) && t > now - 7 * feedbackDay);
  return !state.disabled && now - state.first >= feedbackDay && recent.length < 3 &&
    !recent.some(t => now - t < feedbackDay);
}
