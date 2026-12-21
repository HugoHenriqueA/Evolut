import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const goalsValidator = v.object({
  weightKg: v.number(),
  waterMl: v.number(),
  calories: v.number(),
  proteinGrams: v.number(),
  workoutsPerMonth: v.number(),
});

export const profileValidator = v.object({
  name: v.string(),
  weightKg: v.number(),
  initialWeightKg: v.number(),
  heightCm: v.number(),
  goals: goalsValidator,
  updatedAt: v.number(),
});

const intakeChoices = v.object({ selected: v.array(v.string()), other: v.string() });

export const movementPoint = v.object({
  lat: v.number(), lon: v.number(), time: v.number(), segment: v.number(),
});
export const movementKind = v.union(v.literal("walk"), v.literal("run"), v.literal("steps"), v.literal("manual"));

export const intakeValidator = v.object({
  setup: v.optional(v.object({
    status: v.union(v.literal("complete"), v.literal("skipped")),
    budget: v.union(v.literal(""), v.literal("economic"), v.literal("flexible")),
    meals: v.union(v.literal(""), v.literal("home"), v.literal("quick"), v.literal("outside")),
    movement: v.union(v.literal(""), v.literal("home"), v.literal("gym"), v.literal("adaptations")),
    accessNotes: v.string(),
    sensitiveConsentVersion: v.optional(v.literal("1")),
    healthDisclosure: v.optional(v.union(v.literal("yes"), v.literal("no"), v.literal("private"))),
    accessibilityDisclosure: v.optional(v.union(v.literal("yes"), v.literal("no"), v.literal("private"))),
    choices: v.optional(v.object({
      goal: v.optional(intakeChoices),
      focus: intakeChoices,
      accessibility: intakeChoices,
      movement: intakeChoices,
      meals: intakeChoices,
      budget: intakeChoices,
    })),
  })),
  focus: v.optional(v.array(v.union(v.literal("nutrition"), v.literal("water"), v.literal("workouts")))),
  preferences: v.array(v.string()),
  restrictions: v.array(v.string()),
  allergies: v.array(v.string()),
  healthConditions: v.array(v.string()),
  otherPreference: v.string(),
  otherRestriction: v.string(),
  otherAllergy: v.string(),
  otherCondition: v.string(),
});

export const foodValidator = v.object({
  foodKey: v.string(),
  name: v.string(),
  brand: v.optional(v.string()),
  quantityGrams: v.number(),
  calories: v.number(),
  proteinGrams: v.number(),
  carbsGrams: v.number(),
  fatGrams: v.number(),
});

export const workoutSetValidator = v.object({
  repetitions: v.number(),
  weightKg: v.number(),
  completed: v.boolean(),
});

export const workoutExerciseValidator = v.object({
  exerciseId: v.string(),
  name: v.string(),
  sets: v.array(workoutSetValidator),
});

export const challengeKind = v.union(v.literal("training"), v.literal("movement"));

export const schema = defineSchema({
  challengeRooms: defineTable({
    kind: challengeKind, inviteCode: v.string(), weekStart: v.string(),
  }).index("by_invite", ["inviteCode"]),
  challengeMembers: defineTable({
    roomId: v.id("challengeRooms"), userId: v.string(), alias: v.string(),
    kind: challengeKind, weekStart: v.string(), host: v.boolean(),
  })
    .index("by_user_week", ["userId", "weekStart"])
    .index("by_room_user", ["roomId", "userId"]),
  movementLogs: defineTable({
    userId: v.string(), clientId: v.string(), day: v.string(), kind: movementKind,
    steps: v.union(v.number(), v.null()), distanceMeters: v.number(), durationSeconds: v.number(),
    startedAt: v.number(), hasRoute: v.boolean(),
  })
    .index("by_user_day", ["userId", "day"])
    .index("by_user_client", ["userId", "clientId"]),
  movementRoutes: defineTable({
    userId: v.string(), logId: v.id("movementLogs"), points: v.array(movementPoint),
  }).index("by_user_log", ["userId", "logId"]),
  nutritionIntakes: defineTable({
    userId: v.string(),
    answers: intakeValidator,
    sensitiveConsentAt: v.optional(v.number()),
  }).index("by_user", ["userId"]),
  profiles: defineTable({
    userId: v.string(),
    name: v.string(),
    fullName: v.optional(v.string()),
    mobilePhone: v.optional(v.string()),
    termsAcceptedVersion: v.optional(v.string()),
    termsAcceptedAt: v.optional(v.number()),
    genderDescription: v.optional(v.string()),
    identityCompletedAt: v.optional(v.number()),
    gender: v.optional(v.union(
      v.literal("male"), v.literal("female"), v.literal("nonbinary"),
      v.literal("other"), v.literal("undisclosed"), v.literal("genderfluid"), v.literal("agender"),
    )),
    weightKg: v.number(),
    initialWeightKg: v.number(),
    heightCm: v.number(),
    goals: goalsValidator,
    legacyImportKeys: v.array(v.string()),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  hydrationEntries: defineTable({
    userId: v.string(),
    day: v.string(),
    amountMl: v.number(),
    createdAt: v.number(),
    legacyId: v.optional(v.string()),
  })
    .index("by_user_day", ["userId", "day"])
    .index("by_user_day_created", ["userId", "day", "createdAt"]),

  meals: defineTable({
    userId: v.string(),
    day: v.string(),
    mealType: v.string(),
    eatenAt: v.number(),
    foods: v.array(foodValidator),
    calories: v.number(),
    proteinGrams: v.number(),
    carbsGrams: v.number(),
    fatGrams: v.number(),
    legacyId: v.optional(v.string()),
  })
    .index("by_user_day", ["userId", "day"])
    .index("by_user_day_time", ["userId", "day", "eatenAt"]),

  workoutSessions: defineTable({
    userId: v.string(),
    day: v.string(),
    workoutId: v.string(),
    name: v.string(),
    startedAt: v.number(),
    endedAt: v.optional(v.number()),
    exercises: v.array(workoutExerciseValidator),
    completed: v.boolean(),
    durationSeconds: v.optional(v.number()),
    legacyId: v.optional(v.string()),
  })
    .index("by_user_day", ["userId", "day"])
    .index("by_user_day_started", ["userId", "day", "startedAt"]),

  weightLogs: defineTable({
    userId: v.string(),
    day: v.string(),
    weightKg: v.number(),
    createdAt: v.number(),
    legacyId: v.optional(v.string()),
  })
    .index("by_user_day", ["userId", "day"])
    .index("by_user_day_created", ["userId", "day", "createdAt"]),

  foodCatalog: defineTable({
    userId: v.string(),
    foodKey: v.string(),
    name: v.string(),
    brand: v.optional(v.string()),
    quantityGrams: v.number(),
    calories: v.number(),
    proteinGrams: v.number(),
    carbsGrams: v.number(),
    fatGrams: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_food_key", ["userId", "foodKey"]),
});

export default schema;
