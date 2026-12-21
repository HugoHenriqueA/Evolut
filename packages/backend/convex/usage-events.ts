export const usageNames = [
  "landing_view", "signup_started", "signup_submitted", "login_success", "onboarding_completed",
  "screen_home", "screen_workouts", "screen_nutrition", "screen_evolution", "screen_more",
  "screen_achievements", "screen_identity", "screen_movement", "plans_viewed", "launch_selected",
  "workout_started", "workout_saved", "water_added", "meal_added",
] as const;
export type UsageName = typeof usageNames[number];
