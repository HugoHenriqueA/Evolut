import type { Id } from "@app-mobile/backend/convex/_generated/dataModel";
import { exercises, type Exercise } from "./data";

export type SetEntry = { repetitions: number; weightKg: number; completed: boolean };
export type SessionExercise = { exercise: Exercise; sets: SetEntry[] };
type StoredExercise = { exerciseId: string; sets: SetEntry[] };

export type WorkoutDraft = {
  name: string;
  day: string;
  startedAt: number;
  elapsedMs: number;
  exercises: SessionExercise[];
  sessionId?: Id<"workoutSessions">;
};

const storageKey = (accountId: string) => "evolut:workout-draft:" + accountId;

export function restoreWorkoutExercises(rows: StoredExercise[]): SessionExercise[] {
  return rows.flatMap(({ exerciseId, sets }) => {
    const exercise = exercises.find((item) => item.id === exerciseId);
    const validSets = Array.isArray(sets) && sets.length && sets.every((set) =>
      set && Number.isFinite(set.repetitions) && Number.isFinite(set.weightKg) && typeof set.completed === "boolean");
    return exercise && validSets ? [{ exercise, sets }] : [];
  });
}

export function readWorkoutDraft(accountId: string): WorkoutDraft | null {
  try {
    const saved = window.localStorage.getItem(storageKey(accountId));
    if (!saved) return null;
    const { exercises: rows, ...draft } = JSON.parse(saved) as Omit<WorkoutDraft, "exercises"> & { exercises: StoredExercise[] };
    if (typeof draft.name !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(draft.day) ||
      !Number.isFinite(draft.startedAt) || !Number.isFinite(draft.elapsedMs) || draft.elapsedMs < 0) return null;
    const restored = restoreWorkoutExercises(rows);
    return restored.length ? { ...draft, exercises: restored } : null;
  } catch {
    return null;
  }
}

export function storeWorkoutDraft(accountId: string, draft: WorkoutDraft | null): boolean {
  try {
    const key = storageKey(accountId);
    if (draft) {
      const exercises = draft.exercises.map(({ exercise, sets }) => ({ exerciseId: exercise.id, sets }));
      window.localStorage.setItem(key, JSON.stringify({ ...draft, exercises }));
    } else {
      window.localStorage.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}
