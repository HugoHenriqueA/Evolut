import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { getAppUser } from "./auth";
import { isBrazilianMobile, termsVersion } from "./registrationDetails";
import {
  challengeKind,
  foodValidator,
  goalsValidator,
  intakeValidator,
  movementKind,
  movementPoint,
  profileValidator,
  workoutExerciseValidator,
} from "./schema";

const defaultGoals = {
  weightKg: 0,
  waterMl: 0,
  calories: 0,
  proteinGrams: 0,
  workoutsPerMonth: 0,
};

const movementSummary = v.object({
  id: v.id("movementLogs"), day: v.string(), kind: movementKind,
  steps: v.union(v.number(), v.null()), distanceMeters: v.number(), durationSeconds: v.number(),
  startedAt: v.number(), hasRoute: v.boolean(),
});

function movementDistance(points: Array<{ lat: number; lon: number; time: number; segment: number }>) {
  let distance = 0;
  const rad = Math.PI / 180;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (a.segment !== b.segment) continue;
    const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
    const meters = 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
    if (b.time <= a.time || meters / ((b.time - a.time) / 1000) > 20) throw new ConvexError("INVALID_ROUTE");
    distance += meters;
  }
  return distance;
}

function daySteps(rows: Array<{ kind: string; steps: number | null }>) {
  const manual = rows.find(row => row.kind === "manual");
  return manual?.steps ?? rows.filter(row => row.kind !== "manual").reduce((sum, row) => sum + (row.steps ?? 0), 0);
}

export const getMovementOverview = query({
  args: { day: v.string() },
  returns: v.object({ todaySteps: v.number(), manualSteps: v.union(v.number(), v.null()), recent: v.array(movementSummary) }),
  handler: async (ctx, { day }) => {
    const user = await requireUser(ctx);
    const [today, recent] = await Promise.all([
      ctx.db.query("movementLogs").withIndex("by_user_day", q => q.eq("userId", user.id).eq("day", day)).take(200),
      ctx.db.query("movementLogs").withIndex("by_user_day", q => q.eq("userId", user.id)).order("desc").take(30),
    ]);
    return {
      todaySteps: daySteps(today), manualSteps: today.find(row => row.kind === "manual")?.steps ?? null,
      recent: recent.map(row => ({ id: row._id, day: row.day, kind: row.kind, steps: row.steps,
        distanceMeters: row.distanceMeters, durationSeconds: row.durationSeconds, startedAt: row.startedAt,
        hasRoute: row.hasRoute })),
    };
  },
});

export const getMovementRoute = query({
  args: { id: v.id("movementLogs") },
  returns: v.union(v.null(), v.array(movementPoint)),
  handler: async (ctx, { id }) => {
    const user = await requireUser(ctx);
    const row = await ctx.db.get(id);
    if (!row || row.userId !== user.id) return null;
    const route = await ctx.db.query("movementRoutes").withIndex("by_user_log", q => q.eq("userId", user.id).eq("logId", id)).unique();
    return route?.points ?? null;
  },
});

export const saveMovement = mutation({
  args: {
    clientId: v.string(), day: v.string(), kind: movementKind, steps: v.union(v.number(), v.null()),
    distanceMeters: v.number(), durationSeconds: v.number(), startedAt: v.number(), points: v.array(movementPoint),
  },
  returns: v.id("movementLogs"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const date = new Date(args.day + "T12:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args.day) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== args.day || !/^[a-zA-Z0-9:_-]{1,100}$/.test(args.clientId) ||
        !Number.isFinite(args.startedAt) || args.startedAt < 946684800000 || args.startedAt > Date.now() + 300000 ||
        !Number.isFinite(args.distanceMeters) || args.distanceMeters < 0 || args.distanceMeters > 100000 ||
        !Number.isInteger(args.durationSeconds) || args.durationSeconds < 0 || args.durationSeconds > 86400 ||
        (args.steps !== null && (!Number.isInteger(args.steps) || args.steps < 0 || args.steps > 100000)) ||
        args.points.length > 1500) throw new ConvexError("INVALID_MOVEMENT");
    if (args.kind === "manual" && (args.steps === null || args.points.length || args.distanceMeters || args.durationSeconds))
      throw new ConvexError("INVALID_MOVEMENT");
    if (args.kind === "steps" && (args.steps === null || args.points.length || args.distanceMeters))
      throw new ConvexError("INVALID_MOVEMENT");
    for (const p of args.points) {
      if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 85 ||
          Math.abs(p.lon) > 180 || !Number.isFinite(p.time) || p.time < args.startedAt - 60000 ||
          p.time > Date.now() + 300000 || !Number.isInteger(p.segment) || p.segment < 0 || p.segment > 1500)
        throw new ConvexError("INVALID_ROUTE");
    }
    const distanceMeters = args.points.length > 1 ? Math.round(movementDistance(args.points)) : Math.round(args.distanceMeters);
    if (distanceMeters > 100000) throw new ConvexError("INVALID_ROUTE");
    const clientId = args.kind === "manual" ? "manual:" + args.day : args.clientId;
    const existing = await ctx.db.query("movementLogs").withIndex("by_user_client", q => q.eq("userId", user.id).eq("clientId", clientId)).unique();
    const { points, ...fields } = args;
    const hasRoute = points.length > 1 && distanceMeters > 0;
    const value = { ...fields, clientId, distanceMeters, hasRoute };
    if (existing) {
      if (args.kind === "manual" && existing.kind === "manual") await ctx.db.patch(existing._id, value);
      return existing._id;
    }
    const id = await ctx.db.insert("movementLogs", { userId: user.id, ...value });
    if (hasRoute) await ctx.db.insert("movementRoutes", { userId: user.id, logId: id, points });
    return id;
  },
});

export const deleteMovement = mutation({
  args: { id: v.id("movementLogs") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const user = await requireUser(ctx);
    const row = await ctx.db.get(id);
    if (!row || row.userId !== user.id) throw new ConvexError("NOT_FOUND");
    const route = await ctx.db.query("movementRoutes").withIndex("by_user_log", q => q.eq("userId", user.id).eq("logId", id)).unique();
    if (route) await ctx.db.delete(route._id);
    await ctx.db.delete(id);
    return null;
  },
});

export const deleteMovementHistory = mutation({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const rows = await ctx.db.query("movementLogs").withIndex("by_user_day", q => q.eq("userId", user.id)).take(20);
    for (const row of rows) {
      const route = await ctx.db.query("movementRoutes").withIndex("by_user_log", q => q.eq("userId", user.id).eq("logId", row._id)).unique();
      if (route) await ctx.db.delete(route._id);
      await ctx.db.delete(row._id);
    }
    return rows.length === 20;
  },
});

const genderValidator = v.union(
  v.literal("male"), v.literal("female"), v.literal("nonbinary"),
  v.literal("other"), v.literal("undisclosed"), v.literal("genderfluid"), v.literal("agender"),
);

export const getMemberIdentity = query({
  args: {},
  returns: v.union(v.null(), v.object({
    fullName: v.string(), displayName: v.string(), gender: genderValidator, genderDescription: v.optional(v.string()), mobilePhone: v.optional(v.string()),
  })),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const profile = await findProfile(ctx, user.id);
    if (!profile?.fullName || !profile.gender) return null;
    return { fullName: profile.fullName, displayName: profile.name, gender: profile.gender,
      ...(profile.genderDescription ? { genderDescription: profile.genderDescription } : {}),
      ...(profile.mobilePhone ? { mobilePhone: profile.mobilePhone } : {}) };
  },
});

export const saveMemberIdentity = mutation({
  args: { fullName: v.string(), displayName: v.string(), gender: genderValidator, genderDescription: v.optional(v.string()), mobilePhone: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const fullName = args.fullName.trim().replace(/\s+/g, " ");
    const displayName = args.displayName.trim().replace(/\s+/g, " ") || fullName.split(" ")[0];
    const genderDescription = args.genderDescription?.trim().replace(/\s+/g, " ") || "";
    if (args.mobilePhone && !isBrazilianMobile(args.mobilePhone)) throw new ConvexError("Informe um celular com DDD.");
    if (genderDescription.length > 80) throw new ConvexError("INVALID_GENDER_DESCRIPTION");
    if (fullName.length < 2 || fullName.length > 100 || !/\p{L}/u.test(fullName) ||
        displayName.length > 60 || !/\p{L}/u.test(displayName)) {
      throw new ConvexError("INVALID_NAME");
    }
    const profile = await ensureProfile(ctx, user);
    const existing = await findProfile(ctx, user.id);
    const now = Date.now();
    await ctx.db.patch(profile._id, {
      fullName, name: displayName, gender: args.gender,
      ...(args.mobilePhone !== undefined ? { mobilePhone: args.mobilePhone || undefined } : {}),
      genderDescription: args.gender === "other" && genderDescription ? genderDescription : undefined,
      identityCompletedAt: existing?.identityCompletedAt ?? now, updatedAt: now,
    });
    return null;
  },
});

const achievementValidator = v.object({
  key: v.string(), title: v.string(), description: v.string(),
  category: v.union(v.literal("profile"), v.literal("workouts"), v.literal("water"), v.literal("meals"), v.literal("weight")),
  progress: v.number(), target: v.number(), unlockedAt: v.union(v.number(), v.null()),
});

async function achievementEvents(ctx: QueryCtx, user: { id: string }) {
    const [profile, workouts, water, meals, weights] = await Promise.all([
      findProfile(ctx, user.id),
      ctx.db.query("workoutSessions").withIndex("by_user_day", q => q.eq("userId", user.id)).order("asc").take(500),
      ctx.db.query("hydrationEntries").withIndex("by_user_day", q => q.eq("userId", user.id)).order("asc").take(1500),
      ctx.db.query("meals").withIndex("by_user_day", q => q.eq("userId", user.id)).order("asc").take(1000),
      ctx.db.query("weightLogs").withIndex("by_user_day", q => q.eq("userId", user.id)).order("asc").take(500),
    ]);
    function uniqueDays(rows: Array<{ day: string; time: number }>) {
      const days = new Map<string, number>();
      for (const row of rows) if (!days.has(row.day)) days.set(row.day, row.time);
      return [...days.values()];
    }
    const training = workouts.filter(w => w.completed).map(w => w.endedAt ?? w.startedAt);
    const trainingDays = uniqueDays(workouts.filter(w => w.completed).map(w => ({ day: w.day, time: w.endedAt ?? w.startedAt })));
    const waterDays = uniqueDays(water.filter(w => w.amountMl > 0).map(w => ({ day: w.day, time: w.createdAt })));
    const mealDays = uniqueDays(meals.map(m => ({ day: m.day, time: m.eatenAt })));
    const weightDays = uniqueDays(weights.map(w => ({ day: w.day, time: w.createdAt })));
    const identity = profile?.fullName && profile.gender ? [profile.identityCompletedAt ?? profile.updatedAt] : [];
    return { training, trainingDays, waterDays, mealDays, weightDays, identity };
}

export const getAchievements = query({
  args: {},
  returns: v.array(achievementValidator),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const { training, trainingDays, waterDays, mealDays, weightDays, identity } = await achievementEvents(ctx, user);
    const badge = (
      key: string, title: string, description: string,
      category: "profile" | "workouts" | "water" | "meals" | "weight",
      events: number[], target: number,
    ) => ({
      key, title, description, category, target,
      progress: Math.min(events.length, target),
      unlockedAt: events.length >= target ? events[target - 1] : null,
    });
    return [
      badge("identity", "Primeiro passo", "Complete seu perfil no Evolut Fit.", "profile", identity, 1),
      badge("workout-first", "Em movimento", "Finalize seu primeiro treino.", "workouts", training, 1),
      badge("workout-five", "Ritmo ativo", "Finalize 5 treinos.", "workouts", training, 5),
      badge("workout-fifteen", "Constância", "Finalize 15 treinos.", "workouts", training, 15),
      badge("workout-days", "Semana em ação", "Treine em 7 dias diferentes.", "workouts", trainingDays, 7),
      badge("water-first", "Dose de água", "Registre sua hidratação pela primeira vez.", "water", waterDays, 1),
      badge("water-days", "Hidratação em dia", "Registre água em 7 dias diferentes.", "water", waterDays, 7),
      badge("meals-first", "À mesa", "Registre sua primeira refeição.", "meals", mealDays, 1),
      badge("meals-days", "Diário presente", "Registre refeições em 7 dias diferentes.", "meals", mealDays, 7),
      badge("weight-days", "Acompanhar é cuidar", "Registre seu peso em 3 dias diferentes, se desejar.", "weight", weightDays, 3),
    ];
  },
});

const medalLevel = v.union(v.literal("bronze"), v.literal("silver"), v.literal("gold"));
const medalCollection = v.object({
  key: v.string(), title: v.string(), description: v.string(),
  category: v.union(v.literal("profile"), v.literal("workouts"), v.literal("water"), v.literal("meals"), v.literal("weight"), v.literal("movement")),
  progress: v.number(),
  levels: v.array(v.object({ level: medalLevel, target: v.number(), unlockedAt: v.union(v.number(), v.null()) })),
});

export const getMedalCollections = query({
  args: {},
  returns: v.array(medalCollection),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const { training, trainingDays, waterDays, mealDays, weightDays, identity } = await achievementEvents(ctx, user);
    const movement = await ctx.db.query("movementLogs").withIndex("by_user_day", q => q.eq("userId", user.id)).order("asc").take(500);
    const days = new Map<string, { automatic: number; manual: number | null; time: number }>();
    for (const row of movement) {
      const day = days.get(row.day) ?? { automatic: 0, manual: null, time: row.startedAt };
      if (row.kind === "manual") day.manual = row.steps;
      else day.automatic += row.steps ?? 0;
      days.set(row.day, day);
    }
    let stepTotal = 0;
    const stepProgress = [...days.values()].map(day => ({ total: stepTotal += day.manual ?? day.automatic, time: day.time }));
    const routes = movement.filter(row => row.hasRoute && row.distanceMeters > 0).map(row => row.startedAt);
    function collection(
      key: string, title: string, description: string, category: "workouts" | "water" | "meals" | "weight",
      events: number[], targets: [number, number, number],
    ) {
      return {
        key, title, description, category, progress: events.length,
        levels: (["bronze", "silver", "gold"] as const).map((level, index) => ({
          level, target: targets[index],
          unlockedAt: events.length >= targets[index] ? events[targets[index] - 1] : null,
        })),
      };
    }
    return [
      { key: "identity", title: "Primeiro passo", description: "Complete seu perfil.", category: "profile" as const,
        progress: identity.length, levels: [{ level: "bronze" as const, target: 1, unlockedAt: identity[0] ?? null }] },
      { key: "steps", title: "Passos acumulados", description: "Acumule passos registrados nas atividades ou manualmente.",
        category: "movement" as const, progress: stepTotal,
        levels: (["bronze", "silver", "gold"] as const).map((level, index) => {
          const target = [500, 2500, 10000][index];
          return { level, target, unlockedAt: stepProgress.find(day => day.total >= target)?.time ?? null };
        }) },
      { key: "routes", title: "Explorador de rotas", description: "Salve percursos com mapa no seu histórico.",
        category: "movement" as const, progress: routes.length,
        levels: (["bronze", "silver", "gold"] as const).map((level, index) => ({
          level, target: [1, 5, 15][index], unlockedAt: routes[[1, 5, 15][index] - 1] ?? null,
        })) },
      collection("training", "Em movimento", "Finalize sessões de treino.", "workouts", training, [1, 5, 15]),
      collection("training-days", "Constância no treino", "Treine em dias diferentes.", "workouts", trainingDays, [3, 7, 20]),
      collection("water", "Hidratação em dia", "Registre água em dias diferentes.", "water", waterDays, [1, 7, 30]),
      collection("meals", "Diário à mesa", "Registre refeições em dias diferentes.", "meals", mealDays, [1, 7, 30]),
      collection("weight", "Acompanhar é cuidar", "Registre seu peso em dias diferentes, se desejar.", "weight", weightDays, [1, 3, 7]),
    ];
  },
});

const dashboardProfileValidator = profileValidator;
const hydrationEntryValidator = v.object({
  id: v.id("hydrationEntries"),
  day: v.string(),
  amountMl: v.number(),
  createdAt: v.number(),
});
const mealValidator = v.object({
  id: v.id("meals"),
  day: v.string(),
  mealType: v.string(),
  eatenAt: v.number(),
  foods: v.array(foodValidator),
  calories: v.number(),
  proteinGrams: v.number(),
  carbsGrams: v.number(),
  fatGrams: v.number(),
});
const workoutValidator = v.object({
  id: v.id("workoutSessions"),
  day: v.string(),
  workoutId: v.string(),
  name: v.string(),
  startedAt: v.number(),
  endedAt: v.optional(v.number()),
  exercises: v.array(workoutExerciseValidator),
  completed: v.boolean(),
  durationSeconds: v.optional(v.number()),
});
const weightLogValidator = v.object({
  id: v.id("weightLogs"),
  day: v.string(),
  weightKg: v.number(),
  createdAt: v.number(),
});
const foodCatalogValidator = v.object({
  id: v.id("foodCatalog"),
  foodKey: v.string(),
  name: v.string(),
  brand: v.optional(v.string()),
  quantityGrams: v.number(),
  calories: v.number(),
  proteinGrams: v.number(),
  carbsGrams: v.number(),
  fatGrams: v.number(),
  updatedAt: v.number(),
});

async function requireUser(ctx: QueryCtx | MutationCtx) {
  const user = await getAppUser(ctx);
  if (!user) throw new ConvexError("UNAUTHENTICATED");
  return { id: String(user._id), name: user.name || "Usuário" };
}

export const getIntake = query({
  args: {},
  returns: v.union(intakeValidator, v.null()),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const intake = await ctx.db.query("nutritionIntakes")
      .withIndex("by_user", (q) => q.eq("userId", user.id)).unique();
    return intake?.answers ?? null;
  },
});

export const saveIntake = mutation({
  args: {
    answers: v.union(intakeValidator, v.null()),
    preservePreviousOnSkip: v.optional(v.boolean()),
    weights: v.optional(v.object({
      weightKg: v.optional(v.number()),
      goalWeightKg: v.optional(v.number()),
      day: v.string(),
    })),
  },
  returns: v.null(),
  handler: async (ctx, { answers, weights, preservePreviousOnSkip }) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db.query("nutritionIntakes")
      .withIndex("by_user", (q) => q.eq("userId", user.id)).unique();
    if (answers === null) {
      if (existing) await ctx.db.delete(existing._id);
      return null;
    }
    if (weights) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(weights.day) ||
        [weights.weightKg, weights.goalWeightKg].some((value) =>
          value !== undefined && (!Number.isFinite(value) || value < 1 || value > 1000))) {
        throw new ConvexError("Confira os valores de peso informados.");
      }
      const profile = await ensureProfile(ctx, user);
      const setInitial = weights.weightKg !== undefined && profile.weightKg === 0;
      await ctx.db.patch(profile._id, {
        ...(setInitial ? { weightKg: weights.weightKg!, initialWeightKg: weights.weightKg! } : {}),
        ...(weights.goalWeightKg !== undefined ? { goals: { ...profile.goals, weightKg: weights.goalWeightKg } } : {}),
        updatedAt: Date.now(),
      });
      if (setInitial) {
        await ctx.db.insert("weightLogs", {
          userId: user.id, day: weights.day, weightKg: weights.weightKg!, createdAt: Date.now(),
        });
      }
    }
    const { setup, ...responses } = answers;
    if (preservePreviousOnSkip && setup?.status === "skipped" && existing) {
      await ctx.db.patch(existing._id, {
        answers: {
          ...existing.answers,
          setup: { ...(existing.answers.setup ?? setup), status: "skipped" },
        },
      });
      return null;
    }
    if (setup && setup.accessNotes.length > 200) {
      throw new ConvexError("As observações de acessibilidade ultrapassam o limite de tamanho.");
    }
    if (setup?.choices && Object.values(setup.choices).some(({ selected, other }) =>
      other.length > 200 || selected.length > 20 || selected.some((choice) => choice.length > 80),
    )) {
      throw new ConvexError("Uma das opções ultrapassa o limite de tamanho.");
    }
    for (const value of Object.values(responses)) {
      if (typeof value === "string" ? value.length > 200 :
        value.length > 20 || value.some((item) => item.length > 80)) {
        throw new ConvexError("Uma das respostas ultrapassa o limite de tamanho.");
      }
    }
    const disclosure = answers.setup?.healthDisclosure;
    let savedAnswers = disclosure === "no" || disclosure === "private"
      ? { ...answers, healthConditions: [], otherCondition: "" }
      : answers;
    if (savedAnswers.setup && ["no", "private"].includes(savedAnswers.setup.accessibilityDisclosure ?? "")) {
      const setup = savedAnswers.setup;
      savedAnswers = {
        ...savedAnswers,
        setup: {
          ...setup,
          accessNotes: "",
          ...(setup.choices ? { choices: { ...setup.choices, accessibility: { selected: [], other: "" } } } : {}),
        },
      };
    }
    const requiresConsent = Boolean(
      savedAnswers.setup?.healthDisclosure === "yes" ||
      savedAnswers.setup?.accessibilityDisclosure === "yes" ||
      savedAnswers.setup?.accessNotes.trim() ||
      savedAnswers.setup?.choices?.accessibility.selected.some((value) => value !== "undisclosed") ||
      savedAnswers.healthConditions.length ||
      savedAnswers.otherCondition.trim() ||
      savedAnswers.otherAllergy.trim() ||
      savedAnswers.otherRestriction.trim() ||
      [...savedAnswers.allergies, ...savedAnswers.restrictions].some(
        (value) => value !== "Nenhuma" && value !== "Prefiro não informar",
      ),
    );
    if (requiresConsent && savedAnswers.setup?.sensitiveConsentVersion !== "1") {
      throw new ConvexError("Confirme a autorização para guardar as informações opcionais.");
    }
    const sensitiveConsentAt = requiresConsent ? Date.now() : undefined;
    if (existing) await ctx.db.patch(existing._id, { answers: savedAnswers, sensitiveConsentAt });
    else await ctx.db.insert("nutritionIntakes", {
      userId: user.id,
      answers: savedAnswers,
      ...(sensitiveConsentAt !== undefined ? { sensitiveConsentAt } : {}),
    });
    return null;
  },
});

function defaultProfile(name: string) {
  return {
    name,
    weightKg: 0,
    initialWeightKg: 0,
    heightCm: 0,
    goals: defaultGoals,
    updatedAt: Date.now(),
  };
}

async function findProfile(ctx: QueryCtx | MutationCtx, userId: string) {
  return ctx.db.query("profiles").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
}

async function ensureProfile(ctx: MutationCtx, user: { id: string; name: string }) {
  const existing = await findProfile(ctx, user.id);
  if (existing) return existing;
  const profile = { userId: user.id, ...defaultProfile(user.name), legacyImportKeys: [] };
  const id = await ctx.db.insert("profiles", profile);
  return { _id: id, ...profile };
}

const exportTables = {
  profile: (ctx: QueryCtx, userId: string) => ctx.db.query("profiles").withIndex("by_user", q => q.eq("userId", userId)),
  nutritionPreferences: (ctx: QueryCtx, userId: string) => ctx.db.query("nutritionIntakes").withIndex("by_user", q => q.eq("userId", userId)),
  water: (ctx: QueryCtx, userId: string) => ctx.db.query("hydrationEntries").withIndex("by_user_day", q => q.eq("userId", userId)),
  meals: (ctx: QueryCtx, userId: string) => ctx.db.query("meals").withIndex("by_user_day", q => q.eq("userId", userId)),
  workouts: (ctx: QueryCtx, userId: string) => ctx.db.query("workoutSessions").withIndex("by_user_day", q => q.eq("userId", userId)),
  weight: (ctx: QueryCtx, userId: string) => ctx.db.query("weightLogs").withIndex("by_user_day", q => q.eq("userId", userId)),
  foodCatalog: (ctx: QueryCtx, userId: string) => ctx.db.query("foodCatalog").withIndex("by_user", q => q.eq("userId", userId)),
  activities: (ctx: QueryCtx, userId: string) => ctx.db.query("movementLogs").withIndex("by_user_day", q => q.eq("userId", userId)),
  routes: (ctx: QueryCtx, userId: string) => ctx.db.query("movementRoutes").withIndex("by_user_log", q => q.eq("userId", userId)),
  challengeMemberships: (ctx: QueryCtx, userId: string) => ctx.db.query("challengeMembers").withIndex("by_user_week", q => q.eq("userId", userId)),
};

const privateExportFields = new Set(["userId", "legacyImportKeys", "legacyId", "clientId", "roomId"]);

export const getExportAccount = query({
  args: {},
  returns: v.object({ id: v.string(), name: v.string(), email: v.string(), emailVerified: v.boolean(), createdAt: v.number() }),
  handler: async (ctx) => {
    const user = await getAppUser(ctx);
    if (!user) throw new ConvexError("UNAUTHENTICATED");
    return { id: String(user._id), name: user.name, email: user.email, emailVerified: user.emailVerified, createdAt: user.createdAt };
  },
});

export const getExportPage = query({
  args: {
    accountId: v.string(),
    category: v.union(
      v.literal("profile"), v.literal("nutritionPreferences"), v.literal("water"), v.literal("meals"),
      v.literal("workouts"), v.literal("weight"), v.literal("foodCatalog"), v.literal("activities"),
      v.literal("routes"), v.literal("challengeMemberships"),
    ),
    cursor: v.union(v.string(), v.null()),
  },
  returns: v.object({
    records: v.array(v.record(v.string(), v.any())),
    done: v.boolean(),
    cursor: v.string(),
  }),
  handler: async (ctx, { accountId, category, cursor }) => {
    const user = await getAppUser(ctx);
    if (!user || String(user._id) !== accountId) throw new ConvexError("UNAUTHENTICATED");
    const page = await exportTables[category](ctx, accountId).paginate({ cursor, numItems: 20, maximumBytesRead: 2_000_000 });
    return {
      records: page.page
        .filter(row => row.userId === accountId)
        .map(row => Object.fromEntries(Object.entries(row).filter(([key]) => !privateExportFields.has(key)))),
      done: page.isDone,
      cursor: page.continueCursor,
    };
  },
});


export const recordSignup = internalMutation({
  args: { userId: v.string(), name: v.string(), mobilePhone: v.string(), acceptedVersion: v.literal(termsVersion) },
  returns: v.null(),
  handler: async (ctx, { userId, name, mobilePhone, acceptedVersion }) => {
    if (!isBrazilianMobile(mobilePhone)) throw new ConvexError("Celular inválido.");
    const profile = await findProfile(ctx, userId);
    if (profile?.termsAcceptedAt !== undefined) return null;
    const acceptance = { mobilePhone, termsAcceptedVersion: acceptedVersion, termsAcceptedAt: Date.now() };
    if (profile) await ctx.db.patch(profile._id, acceptance);
    else await ctx.db.insert("profiles", { userId, ...defaultProfile(name), legacyImportKeys: [], ...acceptance });
    return null;
  },
});

function nextMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  if (!year || !monthNumber || monthNumber < 1 || monthNumber > 12) {
    throw new ConvexError("Mês inválido; use YYYY-MM.");
  }
  const date = new Date(Date.UTC(year, monthNumber, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function historyStart(day: string) {
  const parsed = new Date(`${day}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime())) throw new ConvexError("Dia inválido; use YYYY-MM-DD.");
  parsed.setUTCDate(parsed.getUTCDate() - 90);
  return parsed.toISOString().slice(0, 10);
}

function publicProfile(
  profile: Pick<Doc<"profiles">, "name" | "weightKg" | "initialWeightKg" | "heightCm" | "goals" | "updatedAt">,
  name: string,
) {
  return {
    name: profile.name || name,
    weightKg: profile.weightKg,
    initialWeightKg: profile.initialWeightKg,
    heightCm: profile.heightCm,
    goals: profile.goals,
    updatedAt: profile.updatedAt,
  };
}

function publicMeal({ _id, day, mealType, eatenAt, foods, calories, proteinGrams, carbsGrams, fatGrams }: Doc<"meals">) {
  return { id: _id, day, mealType, eatenAt, foods, calories, proteinGrams, carbsGrams, fatGrams };
}

async function mealsOnDay(ctx: QueryCtx, userId: string, day: string) {
  const meals = await ctx.db.query("meals")
    .withIndex("by_user_day_time", (q) => q.eq("userId", userId).eq("day", day))
    .order("asc")
    .take(200);
  return meals.map(publicMeal);
}

export const getMealsOnDay = query({
  args: { day: v.string() },
  returns: v.array(mealValidator),
  handler: async (ctx, { day }) => {
    const user = await requireUser(ctx);
    const date = new Date(`${day}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) {
      throw new ConvexError("Selecione uma data válida.");
    }
    return mealsOnDay(ctx, user.id, day);
  },
});

export const getDashboard = query({
  args: { day: v.string(), month: v.string() },
  returns: v.object({
    profile: dashboardProfileValidator,
    hydrationEntries: v.array(hydrationEntryValidator),
    hydrationTotalMl: v.number(),
    meals: v.array(mealValidator),
    workouts: v.array(workoutValidator),
    weightLogs: v.array(weightLogValidator),
    foodCatalog: v.array(foodCatalogValidator),
    workoutsThisMonth: v.number(),
  }),
  handler: async (ctx, { day, month }) => {
    const user = await requireUser(ctx);
    const profile = await findProfile(ctx, user.id);
    const dayStart = `${month}-01`;
    const nextMonthStart = `${nextMonth(month)}-01`;
    const recentStart = historyStart(day);
    const [hydration, meals, workouts, monthlyWorkouts, weightLogs, foodCatalog] = await Promise.all([
      ctx.db.query("hydrationEntries").withIndex("by_user_day", (q) => q.eq("userId", user.id).eq("day", day)).order("asc").take(200),
      mealsOnDay(ctx, user.id, day),
      ctx.db.query("workoutSessions").withIndex("by_user_day", (q) => q.eq("userId", user.id).gte("day", recentStart).lte("day", day)).order("desc").take(50),
      ctx.db.query("workoutSessions").withIndex("by_user_day", (q) => q.eq("userId", user.id).gte("day", dayStart).lt("day", nextMonthStart)).take(200),
      ctx.db.query("weightLogs").withIndex("by_user_day", (q) => q.eq("userId", user.id).gte("day", recentStart).lte("day", day)).order("desc").take(100),
      ctx.db.query("foodCatalog").withIndex("by_user", (q) => q.eq("userId", user.id)).order("desc").take(200),
    ]);

    return {
      profile: profile ? publicProfile(profile, user.name) : defaultProfile(user.name),
      hydrationEntries: hydration.map(({ _id, day: entryDay, amountMl, createdAt }) => ({ id: _id, day: entryDay, amountMl, createdAt })),
      hydrationTotalMl: hydration.reduce((total, entry) => total + entry.amountMl, 0),
      meals,
      workouts: workouts.map(({ _id, day: workoutDay, workoutId, name, startedAt, endedAt, exercises, completed, durationSeconds }) => ({ id: _id, day: workoutDay, workoutId, name, startedAt, endedAt, exercises, completed, durationSeconds })),
      weightLogs: weightLogs.map(({ _id, day: logDay, weightKg, createdAt }) => ({ id: _id, day: logDay, weightKg, createdAt })),
      foodCatalog: foodCatalog.map(({ _id, foodKey, name, brand, quantityGrams, calories, proteinGrams, carbsGrams, fatGrams, updatedAt }) => ({ id: _id, foodKey, name, brand, quantityGrams, calories, proteinGrams, carbsGrams, fatGrams, updatedAt })),
      workoutsThisMonth: monthlyWorkouts.filter((workout) => workout.completed).length,
    };
  },
});

async function weeklyActivity(ctx: QueryCtx, userId: string, startDay: string, endDay: string, limit = 500) {
  const [sessions, movement] = await Promise.all([
    ctx.db.query("workoutSessions").withIndex("by_user_day", (q) =>
      q.eq("userId", userId).gte("day", startDay).lte("day", endDay),
    ).take(limit + 1),
    ctx.db.query("movementLogs").withIndex("by_user_day", (q) =>
      q.eq("userId", userId).gte("day", startDay).lte("day", endDay),
    ).take(limit + 1),
  ]);
  const completed = sessions.filter((session) => session.completed);
  const trainingSeconds = completed.reduce((total, workout) => total + Math.max(0, workout.durationSeconds ?? 0), 0);
  const routes = movement.filter((log) => log.kind === "walk" || log.kind === "run");
  const movementSeconds = routes.reduce((total, log) => total + log.durationSeconds, 0);
  const activeDays = new Set([...completed.map((workout) => workout.day), ...routes.map((log) => log.day)]);
  return {
    workouts: completed.length,
    trainingDays: new Set(completed.map((workout) => workout.day)).size,
    activityMinutes: Math.round((trainingSeconds + movementSeconds) / 60),
    activeDays: [...activeDays].sort(),
    limited: sessions.length > limit || movement.length > limit,
  };
}

export const getWeeklyActivity = query({
  args: { startDay: v.string(), endDay: v.string() },
  returns: v.object({
    workouts: v.number(),
    trainingDays: v.number(),
    activityMinutes: v.number(),
    activeDays: v.array(v.string()),
    limited: v.boolean(),
  }),
  handler: async (ctx, { startDay, endDay }) => {
    const user = await requireUser(ctx);
    const start = new Date(startDay + "T00:00:00Z");
    const end = new Date(endDay + "T00:00:00Z");
    const span = end.getTime() - start.getTime();
    if (!Number.isFinite(span) || span < 0 || span > 6 * 86_400_000 ||
      start.toISOString().slice(0, 10) !== startDay || end.toISOString().slice(0, 10) !== endDay) {
      throw new ConvexError("Selecione um período de até sete dias.");
    }

    return weeklyActivity(ctx, user.id, startDay, endDay);
  },
});


const challengeRoomLimit = 6;
const challengeGroupLimit = 4;

function challengeWeek() {
  const now = new Date(Date.now() - 3 * 3_600_000);
  const today = now.toISOString().slice(0, 10);
  const start = new Date(today + "T12:00:00Z");
  start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
  const end = new Date(start.getTime() + 6 * 86_400_000);
  return { today, startDay: start.toISOString().slice(0, 10), endDay: end.toISOString().slice(0, 10) };
}

function challengeAlias(alias: string) {
  const value = alias.trim().replace(/\s+/g, " ");
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,23}$/u.test(value)) {
    throw new ConvexError("Escolha um apelido de até 24 caracteres, sem e-mail.");
  }
  return value;
}

function challengeMemberships(ctx: QueryCtx | MutationCtx, userId: string, weekStart: string) {
  return ctx.db.query("challengeMembers").withIndex("by_user_week", (q) =>
    q.eq("userId", userId).eq("weekStart", weekStart),
  ).take(challengeGroupLimit);
}

export const getChallenges = query({
  args: {},
  returns: v.object({
    startDay: v.string(), endDay: v.string(), trainingDays: v.number(), activeDays: v.number(),
    groups: v.array(v.object({ id: v.id("challengeRooms"), kind: challengeKind })),
  }),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const { today, startDay, endDay } = challengeWeek();
    const [activity, memberships] = await Promise.all([
      weeklyActivity(ctx, user.id, startDay, today),
      challengeMemberships(ctx, user.id, startDay),
    ]);
    return {
      startDay, endDay, trainingDays: activity.trainingDays, activeDays: activity.activeDays.length,
      groups: memberships.map(({ roomId, kind }) => ({ id: roomId, kind })),
    };
  },
});

export const getChallengeGroup = query({
  args: { roomId: v.id("challengeRooms") },
  returns: v.union(v.null(), v.object({
    kind: challengeKind,
    inviteCode: v.string(),
    members: v.array(v.object({ id: v.id("challengeMembers"), alias: v.string(), days: v.number(), you: v.boolean() })),
  })),
  handler: async (ctx, { roomId }) => {
    const user = await requireUser(ctx);
    const membership = await ctx.db.query("challengeMembers").withIndex("by_room_user", (q) =>
      q.eq("roomId", roomId).eq("userId", user.id),
    ).unique();
    const { today, startDay } = challengeWeek();
    if (!membership || membership.weekStart !== startDay) return null;
    const room = await ctx.db.get(roomId);
    if (!room) return null;
    const members = await ctx.db.query("challengeMembers").withIndex("by_room_user", (q) =>
      q.eq("roomId", roomId),
    ).take(challengeRoomLimit);
    const progress = await Promise.all(members.map(async (member) => {
      const activity = await weeklyActivity(ctx, member.userId, startDay, today);
      return {
        id: member._id,
        alias: member.alias,
        days: room.kind === "training" ? activity.trainingDays : activity.activeDays.length,
        you: member.userId === user.id,
      };
    }));
    return { kind: room.kind, inviteCode: room.inviteCode, members: progress };
  },
});

export const createChallengeGroup = mutation({
  args: { kind: challengeKind, inviteCode: v.string(), alias: v.string() },
  returns: v.id("challengeRooms"),
  handler: async (ctx, { kind, inviteCode, alias }) => {
    const user = await requireUser(ctx);
    const nickname = challengeAlias(alias);
    if (!/^[a-f0-9]{24}$/.test(inviteCode)) throw new ConvexError("Não foi possível gerar o convite. Tente novamente.");
    const { startDay } = challengeWeek();
    const memberships = await challengeMemberships(ctx, user.id, startDay);
    const existing = memberships.find((member) => member.host && member.kind === kind);
    if (existing) return existing.roomId;
    if (memberships.length >= challengeGroupLimit) throw new ConvexError("Você já participa de quatro grupos nesta semana.");
    const duplicate = await ctx.db.query("challengeRooms").withIndex("by_invite", (q) =>
      q.eq("inviteCode", inviteCode),
    ).unique();
    if (duplicate) throw new ConvexError("Não foi possível gerar o convite. Tente novamente.");
    const roomId = await ctx.db.insert("challengeRooms", { kind, inviteCode, weekStart: startDay });
    await ctx.db.insert("challengeMembers", { roomId, userId: user.id, alias: nickname, kind, weekStart: startDay, host: true });
    return roomId;
  },
});

export const joinChallengeGroup = mutation({
  args: { inviteCode: v.string(), alias: v.string() },
  returns: v.id("challengeRooms"),
  handler: async (ctx, { inviteCode, alias }) => {
    const user = await requireUser(ctx);
    const nickname = challengeAlias(alias);
    if (!/^[a-f0-9]{24}$/.test(inviteCode)) throw new ConvexError("Convite inválido ou vencido.");
    const room = await ctx.db.query("challengeRooms").withIndex("by_invite", (q) =>
      q.eq("inviteCode", inviteCode),
    ).unique();
    const { startDay } = challengeWeek();
    if (!room || room.weekStart !== startDay) throw new ConvexError("Convite inválido ou vencido.");
    const members = await ctx.db.query("challengeMembers").withIndex("by_room_user", (q) =>
      q.eq("roomId", room._id),
    ).take(challengeRoomLimit);
    if (members.some((member) => member.userId === user.id)) return room._id;
    if (members.length === 0) throw new ConvexError("Convite inválido ou vencido.");
    if (members.length >= challengeRoomLimit) throw new ConvexError("O grupo já está cheio.");
    const memberships = await challengeMemberships(ctx, user.id, startDay);
    if (memberships.length >= challengeGroupLimit) throw new ConvexError("Você já participa de quatro grupos nesta semana.");
    await ctx.db.insert("challengeMembers", { roomId: room._id, userId: user.id, alias: nickname, kind: room.kind, weekStart: startDay, host: false });
    return room._id;
  },
});

export const leaveChallengeGroup = mutation({
  args: { roomId: v.id("challengeRooms") },
  returns: v.null(),
  handler: async (ctx, { roomId }) => {
    const user = await requireUser(ctx);
    const member = await ctx.db.query("challengeMembers").withIndex("by_room_user", (q) =>
      q.eq("roomId", roomId).eq("userId", user.id),
    ).unique();
    if (member) await ctx.db.delete(member._id);
    return null;
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    weightKg: v.optional(v.number()),
    initialWeightKg: v.optional(v.number()),
    heightCm: v.optional(v.number()),
  },
  returns: dashboardProfileValidator,
  handler: async (ctx, patch) => {
    const user = await requireUser(ctx);
    const profile = await ensureProfile(ctx, user);
    const updatedAt = Date.now();
    const next = {
      name: patch.name ?? profile.name,
      weightKg: patch.weightKg ?? profile.weightKg,
      initialWeightKg: patch.initialWeightKg ?? profile.initialWeightKg,
      heightCm: patch.heightCm ?? profile.heightCm,
      goals: profile.goals,
      updatedAt,
    };
    await ctx.db.patch(profile._id, {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.weightKg !== undefined ? { weightKg: patch.weightKg } : {}),
      ...(patch.initialWeightKg !== undefined ? { initialWeightKg: patch.initialWeightKg } : {}),
      ...(patch.heightCm !== undefined ? { heightCm: patch.heightCm } : {}),
      updatedAt,
    });
    return publicProfile(next, user.name);
  },
});

export const updateGoals = mutation({
  args: { goals: goalsValidator },
  returns: dashboardProfileValidator,
  handler: async (ctx, { goals }) => {
    const user = await requireUser(ctx);
    const profile = await ensureProfile(ctx, user);
    const next = { ...profile, goals, updatedAt: Date.now() };
    await ctx.db.patch(profile._id, { goals, updatedAt: next.updatedAt });
    return publicProfile(next, user.name);
  },
});

export const addHydration = mutation({
  args: { amountMl: v.number(), day: v.string() },
  returns: hydrationEntryValidator,
  handler: async (ctx, { amountMl, day }) => {
    if (!Number.isFinite(amountMl) || amountMl <= 0 || amountMl > 10000) throw new ConvexError("Quantidade de água inválida.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new ConvexError("Dia inválido; use YYYY-MM-DD.");
    const user = await requireUser(ctx);
    const createdAt = Date.now();
    const id = await ctx.db.insert("hydrationEntries", { userId: user.id, day, amountMl, createdAt });
    return { id, day, amountMl, createdAt };
  },
});

export const undoHydration = mutation({
  args: { day: v.string() },
  returns: v.union(v.object({ removedAmountMl: v.number(), hydrationTotalMl: v.number() }), v.null()),
  handler: async (ctx, { day }) => {
    const user = await requireUser(ctx);
    const latest = await ctx.db.query("hydrationEntries").withIndex("by_user_day_created", (q) => q.eq("userId", user.id).eq("day", day)).order("desc").first();
    if (!latest) return null;
    await ctx.db.delete(latest._id);
    const remaining = await ctx.db.query("hydrationEntries").withIndex("by_user_day", (q) => q.eq("userId", user.id).eq("day", day)).take(200);
    return { removedAmountMl: latest.amountMl, hydrationTotalMl: remaining.reduce((total, entry) => total + entry.amountMl, 0) };
  },
});

const mealArgs = {
  name: v.string(),
  day: v.string(),
  grams: v.number(),
  calories: v.number(),
  proteinGrams: v.number(),
  carbsGrams: v.number(),
  fatGrams: v.number(),
  mealType: v.string(),
  eatenAt: v.optional(v.number()),
};

export const addMeal = mutation({
  args: mealArgs,
  returns: v.id("meals"),
  handler: async (ctx, meal) => {
    const user = await requireUser(ctx);
    if (!Number.isFinite(meal.grams) || meal.grams <= 0) throw new ConvexError("Quantidade inválida.");
    if (!meal.name.trim() || meal.name.length > 200 || !meal.mealType.trim() ||
      [meal.calories, meal.proteinGrams, meal.carbsGrams, meal.fatGrams].some((value) => !Number.isFinite(value) || value < 0)) {
      throw new ConvexError("Confira o nome, a refeição e os valores nutricionais.");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meal.day)) throw new ConvexError("Dia inválido; use YYYY-MM-DD.");
    const eatenAt = meal.eatenAt ?? Date.now();
    const food = {
      foodKey: `meal:${eatenAt}:${meal.name.trim().toLowerCase()}`,
      name: meal.name.trim(),
      quantityGrams: meal.grams,
      calories: meal.calories,
      proteinGrams: meal.proteinGrams,
      carbsGrams: meal.carbsGrams,
      fatGrams: meal.fatGrams,
    };
    return ctx.db.insert("meals", {
      userId: user.id,
      day: meal.day,
      mealType: meal.mealType,
      eatenAt,
      foods: [food],
      calories: meal.calories,
      proteinGrams: meal.proteinGrams,
      carbsGrams: meal.carbsGrams,
      fatGrams: meal.fatGrams,
    });
  },
});

export const repeatMeal = mutation({
  args: { mealId: v.id("meals"), day: v.string() },
  returns: v.id("meals"),
  handler: async (ctx, { mealId, day }) => {
    const user = await requireUser(ctx);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new ConvexError("Data inválida.");
    const source = await ctx.db.get(mealId);
    if (!source || source.userId !== user.id) {
      throw new ConvexError("Esta refeição não está mais disponível.");
    }
    const { mealType, foods, calories, proteinGrams, carbsGrams, fatGrams } = source;
    return ctx.db.insert("meals", {
      userId: user.id,
      day,
      eatenAt: Date.now(),
      mealType,
      foods,
      calories,
      proteinGrams,
      carbsGrams,
      fatGrams,
    });
  },
});

export const deleteMeal = mutation({
  args: { mealId: v.id("meals") },
  returns: v.boolean(),
  handler: async (ctx, { mealId }) => {
    const user = await requireUser(ctx);
    const meal = await ctx.db.get(mealId);
    if (!meal || meal.userId !== user.id) return false;
    await ctx.db.delete(mealId);
    return true;
  },
});

export const saveWorkout = mutation({
  args: {
    sessionId: v.optional(v.id("workoutSessions")),
    name: v.string(),
    day: v.string(),
    startedAt: v.number(),
    endedAt: v.optional(v.number()),
    exercises: v.array(workoutExerciseValidator),
    completed: v.optional(v.boolean()),
    durationSeconds: v.optional(v.number()),
  },
  returns: v.id("workoutSessions"),
  handler: async (ctx, { sessionId, completed, day, ...workout }) => {
    const user = await requireUser(ctx);
    const storedWorkout = { ...workout, completed: completed ?? true, day, workoutId: `workout-${workout.startedAt}` };
    if (sessionId) {
      const existing = await ctx.db.get(sessionId);
      if (!existing || existing.userId !== user.id) throw new ConvexError("Treino não encontrado.");
      await ctx.db.patch(sessionId, storedWorkout);
      return sessionId;
    }
    return ctx.db.insert("workoutSessions", { userId: user.id, ...storedWorkout });
  },
});

export const addWeight = mutation({
  args: { weightKg: v.number(), day: v.string() },
  returns: v.id("weightLogs"),
  handler: async (ctx, { weightKg, day }) => {
    if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 1000) throw new ConvexError("Peso inválido.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new ConvexError("Dia inválido; use YYYY-MM-DD.");
    const user = await requireUser(ctx);
    const createdAt = Date.now();
    const id = await ctx.db.insert("weightLogs", { userId: user.id, day, weightKg, createdAt });
    const profile = await ensureProfile(ctx, user);
    await ctx.db.patch(profile._id, { weightKg, updatedAt: createdAt });
    return id;
  },
});

export const saveFood = mutation({
  args: {
    name: v.string(),
    caloriesPer100g: v.number(),
    proteinGramsPer100g: v.number(),
    carbsGramsPer100g: v.optional(v.number()),
    fatGramsPer100g: v.optional(v.number()),
  },
  returns: v.id("foodCatalog"),
  handler: async (ctx, { name, caloriesPer100g, proteinGramsPer100g, carbsGramsPer100g = 0, fatGramsPer100g = 0 }) => {
    const user = await requireUser(ctx);
    const foodKey = `user:${name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const food = { foodKey, name: name.trim(), quantityGrams: 100, calories: caloriesPer100g, proteinGrams: proteinGramsPer100g, carbsGrams: carbsGramsPer100g, fatGrams: fatGramsPer100g };
    const existing = await ctx.db.query("foodCatalog").withIndex("by_user_food_key", (q) => q.eq("userId", user.id).eq("foodKey", food.foodKey)).unique();
    const updatedAt = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { ...food, updatedAt });
      return existing._id;
    }
    return ctx.db.insert("foodCatalog", { userId: user.id, ...food, updatedAt });
  },
});

const legacyPayloadValidator = v.object({
  evolut_usuario: v.optional(v.any()),
  evolut_agua: v.optional(v.any()),
  evolut_hidratacao_v2: v.optional(v.any()),
  evolut_treinos_historico: v.optional(v.any()),
  evolut_mapanutri_lista_v2: v.optional(v.any()),
  evolut_nutricao_v1: v.optional(v.any()),
});

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};
}

function finite(value: unknown, fallback = 0) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function legacyDate(value: unknown, fallback: number) {
  const date = typeof value === "number" ? value : Date.parse(String(value ?? ""));
  return Number.isFinite(date) ? date : fallback;
}

function dayFromTimestamp(timestamp: number, timeZone = "UTC") {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(timestamp);
  } catch {
    return new Date(timestamp).toISOString().slice(0, 10);
  }
}

function legacyFood(item: unknown, index: number) {
  const raw = asRecord(item);
  const name = String(raw.nome ?? raw.name ?? raw.description ?? "").trim();
  if (!name) return null;
  return {
    foodKey: String(raw.slug ?? raw.id ?? `legacy-food-${index}`),
    name,
    brand: String(raw.marca ?? raw.brand ?? "") || undefined,
    quantityGrams: finite(raw.quantidade ?? raw.grams, 100),
    calories: finite(raw.kcal100 ?? raw.calorias ?? raw.kcal ?? raw.energia_kcal),
    proteinGrams: finite(raw.prot100 ?? raw.proteina ?? raw.protein ?? raw.proteinGrams),
    carbsGrams: finite(raw.carb100 ?? raw.carboidratos ?? raw.carbs ?? raw.carbsGrams),
    fatGrams: finite(raw.fat100 ?? raw.gorduras ?? raw.fat ?? raw.fatGrams),
  };
}

export const importLegacy = mutation({
  args: { payload: legacyPayloadValidator, importKey: v.string(), timeZone: v.optional(v.string()) },
  returns: v.object({ imported: v.boolean(), counts: v.object({ hydration: v.number(), meals: v.number(), workouts: v.number(), weights: v.number(), foods: v.number() }) }),
  handler: async (ctx, { payload, importKey, timeZone = "UTC" }) => {
    if (!importKey.trim()) throw new ConvexError("importKey é obrigatório.");
    const user = await requireUser(ctx);
    const existing = await findProfile(ctx, user.id);
    if (existing?.legacyImportKeys.includes(importKey)) {
      return { imported: false, counts: { hydration: 0, meals: 0, workouts: 0, weights: 0, foods: 0 } };
    }

    const now = Date.now();
    const legacyUser = asRecord(payload.evolut_usuario);
    const legacyProfile = asRecord(legacyUser.perfil);
    const legacyGoals = asRecord(legacyUser.metas);
    const base = existing ?? { userId: user.id, ...defaultProfile(user.name), legacyImportKeys: [] };
    const profilePatch = {
      name: String(legacyProfile.nome ?? base.name),
      weightKg: finite(legacyProfile.pesoAtual, base.weightKg),
      initialWeightKg: finite(legacyProfile.pesoInicial, base.initialWeightKg),
      heightCm: finite(legacyProfile.altura, base.heightCm),
      goals: {
        weightKg: finite(legacyGoals.peso, base.goals.weightKg),
        waterMl: finite(legacyGoals.agua, base.goals.waterMl),
        calories: finite(legacyGoals.calorias, base.goals.calories),
        proteinGrams: finite(legacyGoals.proteina, base.goals.proteinGrams),
        workoutsPerMonth: finite(legacyGoals.treinosMes, base.goals.workoutsPerMonth),
      },
      legacyImportKeys: [...base.legacyImportKeys, importKey],
      updatedAt: now,
    };
    if (existing) await ctx.db.patch(existing._id, profilePatch);
    else await ctx.db.insert("profiles", { userId: user.id, ...profilePatch });

    const rawHydration = asRecord(payload.evolut_hidratacao_v2);
    const hydrationHistory = Array.isArray(rawHydration.historico) ? rawHydration.historico : [];
    const hydrationDay = /^\d{4}-\d{2}-\d{2}$/.test(String(rawHydration.data ?? "")) ? String(rawHydration.data) : dayFromTimestamp(now);
    const hydrationEntries = hydrationHistory.map((entry: unknown, index: number) => {
      const record = asRecord(entry);
      const amountMl = finite(typeof entry === "number" || typeof entry === "string" ? entry : record.amountMl ?? record.quantidade ?? record.valor);
      return { day: String(record.day ?? record.data ?? hydrationDay), amountMl, createdAt: legacyDate(record.createdAt ?? record.dataHora, now + index), legacyId: `hydration-${index}` };
    }).filter((entry: { amountMl: number }) => entry.amountMl > 0 && entry.amountMl <= 10000);
    if (!hydrationEntries.length) {
      const oldWater = finite(payload.evolut_agua);
      const currentWater = finite(rawHydration.total, oldWater);
      if (currentWater > 0) hydrationEntries.push({ day: hydrationDay, amountMl: currentWater, createdAt: now, legacyId: "hydration-total" });
    }
    for (const entry of hydrationEntries) await ctx.db.insert("hydrationEntries", { userId: user.id, ...entry });

    const nutrition = asRecord(payload.evolut_nutricao_v1 ?? legacyUser.nutricao);
    const rawMeals: unknown[] = Array.isArray(nutrition.refeicoes) ? nutrition.refeicoes : [];
    let mealCount = 0;
    for (let index = 0; index < rawMeals.length; index++) {
      const meal = asRecord(rawMeals[index]);
      const name = String(meal.alimento ?? meal.name ?? "Alimento").trim();
      const grams = Math.max(0, finite(meal.quantidade ?? meal.grams));
      const eatenAt = legacyDate(meal.data ?? meal.eatenAt, now + index);
      if (!grams) continue;
      const food = {
        foodKey: String(meal.foodKey ?? `legacy-meal-${meal.id ?? index}`), name,
        brand: String(meal.marca ?? meal.brand ?? "") || undefined,
        quantityGrams: grams, calories: finite(meal.calorias ?? meal.calories),
        proteinGrams: finite(meal.proteina ?? meal.proteinGrams), carbsGrams: finite(meal.carboidratos ?? meal.carbsGrams),
        fatGrams: finite(meal.gorduras ?? meal.fatGrams),
      };
      await ctx.db.insert("meals", {
        userId: user.id, day: dayFromTimestamp(eatenAt, timeZone), mealType: String(meal.refeicao ?? meal.mealType ?? "lanche"), eatenAt,
        foods: [food], calories: food.calories, proteinGrams: food.proteinGrams, carbsGrams: food.carbsGrams, fatGrams: food.fatGrams,
        legacyId: String(meal.id ?? `legacy-meal-${index}`),
      });
      mealCount++;
    }

    const rawWorkouts: unknown[] = Array.isArray(payload.evolut_treinos_historico) ? payload.evolut_treinos_historico : [];
    let workoutCount = 0;
    for (let index = 0; index < rawWorkouts.length; index++) {
      const workout = asRecord(rawWorkouts[index]);
      const startedAt = legacyDate(workout.data ?? workout.startedAt, now + index);
      const grouped = new Map<string, { exerciseId: string; name: string; sets: Array<{ repetitions: number; weightKg: number; completed: boolean }> }>();
      for (const rawExercise of Array.isArray(workout.exercicios) ? workout.exercicios : []) {
        const exercise = asRecord(rawExercise);
        const exerciseId = String(exercise.exercicioId ?? exercise.exerciseId ?? "legacy-exercise");
        let target = grouped.get(exerciseId);
        if (!target) {
          target = { exerciseId, name: String(exercise.exercicioNome ?? exercise.name ?? exerciseId), sets: [] };
          grouped.set(exerciseId, target);
        }
        target.sets.push({ repetitions: finite(exercise.repeticoes ?? exercise.repetitions), weightKg: finite(exercise.peso ?? exercise.weightKg), completed: Boolean(exercise.concluida ?? exercise.completed) });
      }
      const durationMs = finite(workout.duracao);
      await ctx.db.insert("workoutSessions", {
        userId: user.id, day: dayFromTimestamp(startedAt, timeZone), workoutId: String(workout.treinoId ?? workout.id ?? `legacy-workout-${index}`),
        name: String(workout.treinoNome ?? workout.name ?? "Treino"), startedAt,
        endedAt: durationMs > 0 ? startedAt + durationMs : undefined,
        durationSeconds: durationMs > 0 ? Math.round(durationMs / 1000) : undefined,
        exercises: Array.from(grouped.values()), completed: true, legacyId: String(workout.id ?? `legacy-workout-${index}`),
      });
      workoutCount++;
    }

    const rawFoods = [
      ...(Array.isArray(nutrition.alimentos) ? nutrition.alimentos : []),
      ...(Array.isArray(payload.evolut_mapanutri_lista_v2) ? payload.evolut_mapanutri_lista_v2 : []),
    ];
    let foodCount = 0;
    for (let index = 0; index < rawFoods.length; index++) {
      const food = legacyFood(rawFoods[index], index);
      if (!food) continue;
      const duplicate = await ctx.db.query("foodCatalog").withIndex("by_user_food_key", (q) => q.eq("userId", user.id).eq("foodKey", food.foodKey)).unique();
      if (!duplicate) {
        await ctx.db.insert("foodCatalog", { userId: user.id, ...food, updatedAt: now });
        foodCount++;
      }
    }

    const rawWeightLogs: unknown[] = Array.isArray(asRecord(legacyUser.evolucao).pesos) ? asRecord(legacyUser.evolucao).pesos : [];
    let weightCount = 0;
    for (let index = 0; index < rawWeightLogs.length; index++) {
      const log = asRecord(rawWeightLogs[index]);
      const weightKg = finite(log.peso ?? log.weightKg);
      if (weightKg > 0) {
        await ctx.db.insert("weightLogs", { userId: user.id, day: dayFromTimestamp(legacyDate(log.data, now + index), timeZone), weightKg, createdAt: now + index, legacyId: String(log.id ?? `legacy-weight-${index}`) });
        weightCount++;
      }
    }

    return { imported: true, counts: { hydration: hydrationEntries.length, meals: mealCount, workouts: workoutCount, weights: weightCount, foods: foodCount } };
  },
});
