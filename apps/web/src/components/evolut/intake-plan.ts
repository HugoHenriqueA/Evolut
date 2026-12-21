import { exercises, getPlannedWorkouts } from "./data";
import { readIntakeChoices, type NutritionIntakeResponses } from "./screens/NutritionIntakeQuestionnaire";

export function hasHealthCondition(intake?: NutritionIntakeResponses | null) {
  if (!intake || ["no", "private"].includes(intake.setup?.healthDisclosure ?? "")) return false;
  return intake.setup?.healthDisclosure === "yes" || Boolean(intake.otherCondition.trim()) ||
    intake.healthConditions.some((answer) => !["Nenhuma", "Prefiro não informar"].includes(answer));
}

const mealTimes = ["Café da manhã", "Almoço", "Lanche", "Jantar"] as const;
type MealTime = (typeof mealTimes)[number];
type FoodType = "plant" | "dairy" | "egg" | "fish" | "meat";
type Allergen = "milk" | "egg" | "fish" | "shellfish" | "gluten" | "nuts" | "peanut" | "soy";
type MealIdea = {
  time: MealTime;
  ingredients: string;
  type: FoodType;
  allergens?: Allergen[];
  tags: string[];
};

const meals: MealIdea[] = [
  { time: "Café da manhã", ingredients: "Cuscuz de milho com banana e canela", type: "plant", tags: ["economic", "pantry", "quick", "healthyHabits", "maintainWeight"] },
  { time: "Café da manhã", ingredients: "Tapioca com ovo mexido e mamão", type: "egg", allergens: ["egg"], tags: ["quick", "muscleGain", "fitness"] },
  { time: "Café da manhã", ingredients: "Batata-doce cozida, mamão e sementes de abóbora", type: "plant", tags: ["weightLoss", "seasonal", "batch", "fitness"] },
  { time: "Café da manhã", ingredients: "Banana, mamão e iogurte natural", type: "dairy", allergens: ["milk"], tags: ["quick", "outside", "muscleGain"] },
  { time: "Almoço", ingredients: "Arroz, feijão, couve e cenoura assada", type: "plant", tags: ["economic", "pantry", "family", "batch", "healthyHabits", "maintainWeight"] },
  { time: "Almoço", ingredients: "Arroz, lentilha, abóbora assada e tomate", type: "plant", tags: ["batch", "seasonal", "muscleGain", "fitness"] },
  { time: "Almoço", ingredients: "Frango grelhado, arroz, feijão e abobrinha", type: "meat", tags: ["batch", "outside", "family", "muscleGain"] },
  { time: "Almoço", ingredients: "Peixe assado, batata e salada de repolho", type: "fish", allergens: ["fish"], tags: ["home", "weightLoss", "fitness"] },
  { time: "Almoço", ingredients: "Grão-de-bico, arroz, pepino e tomate", type: "plant", tags: ["quick", "weightLoss", "healthyHabits"] },
  { time: "Lanche", ingredients: "Maçã, banana e sementes de abóbora", type: "plant", tags: ["economic", "quick", "seasonal", "healthyHabits", "maintainWeight"] },
  { time: "Lanche", ingredients: "Batata-doce assada e grão-de-bico crocante", type: "plant", tags: ["batch", "pantry", "muscleGain", "fitness"] },
  { time: "Lanche", ingredients: "Iogurte natural e mamão", type: "dairy", allergens: ["milk"], tags: ["quick", "outside", "muscleGain"] },
  { time: "Lanche", ingredients: "Laranja e milho cozido", type: "plant", tags: ["economic", "seasonal", "weightLoss", "outside"] },
  { time: "Jantar", ingredients: "Sopa de feijão com abóbora e couve", type: "plant", tags: ["economic", "pantry", "family", "batch", "healthyHabits", "maintainWeight"] },
  { time: "Jantar", ingredients: "Lentilha com arroz, brócolis e cenoura", type: "plant", tags: ["batch", "muscleGain", "fitness", "pantry"] },
  { time: "Jantar", ingredients: "Omelete de tomate, mandioca cozida e salada de folhas", type: "egg", allergens: ["egg"], tags: ["quick", "home", "weightLoss"] },
  { time: "Jantar", ingredients: "Frango desfiado com batata-doce e brócolis", type: "meat", tags: ["batch", "family", "muscleGain", "fitness"] },
  { time: "Jantar", ingredients: "Abobrinha recheada com arroz e grão-de-bico", type: "plant", tags: ["home", "seasonal", "weightLoss", "healthyHabits"] },
  { time: "Café da manhã", ingredients: "Ovo mexido com pão francês e laranja", type: "egg", allergens: ["egg","gluten"], tags: ["weightLoss","home","batch"] },
  { time: "Café da manhã", ingredients: "Mandioca cozida com banana e sementes de girassol", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Café da manhã", ingredients: "Creme de milho, maçã e canela", type: "plant", tags: ["weightLoss","quick","seasonal"] },
  { time: "Café da manhã", ingredients: "Tapioca com banana e coco ralado", type: "plant", tags: ["weightLoss","home","batch"] },
  { time: "Café da manhã", ingredients: "Fubá cozido com pera e canela", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Café da manhã", ingredients: "Arroz doce de coco com mamão", type: "plant", tags: ["weightLoss","quick","seasonal"] },
  { time: "Almoço", ingredients: "Frango assado, mandioca, vagem e tomate", type: "meat", tags: ["weightLoss","home","batch"] },
  { time: "Almoço", ingredients: "Arroz, feijão-fradinho, beterraba e couve", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Almoço", ingredients: "Lentilha, batata assada e salada de pepino", type: "plant", tags: ["weightLoss","quick","seasonal"] },
  { time: "Almoço", ingredients: "Arroz com ervilha, abóbora e salada de repolho", type: "plant", tags: ["weightLoss","home","batch"] },
  { time: "Almoço", ingredients: "Feijão-preto, mandioca e abobrinha refogada", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Almoço", ingredients: "Grão-de-bico com batata, cenoura e folhas", type: "plant", tags: ["weightLoss","quick","seasonal"] },
  { time: "Lanche", ingredients: "Pera com iogurte natural", type: "dairy", allergens: ["milk"], tags: ["weightLoss","home","batch"] },
  { time: "Lanche", ingredients: "Tapioca recheada com banana e canela", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Lanche", ingredients: "Mamão com sementes de girassol", type: "plant", tags: ["weightLoss","quick","seasonal"] },
  { time: "Lanche", ingredients: "Pipoca caseira e mexerica", type: "plant", tags: ["weightLoss","home","batch"] },
  { time: "Lanche", ingredients: "Mandioca assada e melão", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Lanche", ingredients: "Pêssego e cuscuz de milho", type: "plant", tags: ["weightLoss","quick","seasonal"] },
  { time: "Jantar", ingredients: "Sopa de lentilha, cenoura e couve", type: "plant", tags: ["weightLoss","home","batch"] },
  { time: "Jantar", ingredients: "Arroz, feijão-branco e legumes assados", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Jantar", ingredients: "Polenta, grão-de-bico e espinafre", type: "plant", tags: ["weightLoss","quick","seasonal"] },
  { time: "Jantar", ingredients: "Purê de mandioca com ervilha e abobrinha", type: "plant", tags: ["weightLoss","home","batch"] },
  { time: "Jantar", ingredients: "Batata assada com feijão-preto, tomate e couve", type: "plant", tags: ["weightLoss","economic","pantry"] },
  { time: "Jantar", ingredients: "Abóbora recheada com lentilha e arroz", type: "plant", tags: ["weightLoss","quick","seasonal"] },
];

const allergens: Record<string, Allergen> = {
  lactose: "milk", leite: "milk", ovos: "egg", peixe: "fish",
  marisco: "shellfish", "frutos do mar": "shellfish", "crustáceos": "shellfish",
  "glúten": "gluten", trigo: "gluten", oleaginosas: "nuts", amendoim: "peanut", soja: "soy",
};

export function getMealPlan(intake: NutritionIntakeResponses, day: string) {
  const limits = [...intake.allergies, ...intake.restrictions]
    .filter((value) => !["Nenhuma", "Prefiro não informar"].includes(value));
  const foodPreferences = intake.preferences.filter((value) => !["Sem preferência", "Prefiro não informar"].includes(value));
  const supportedPreferences = ["Onívora (consumo carnes)", "Vegana", "Vegetariana", "Pescetariana", "Halal", "Kosher"];
  const needsReview = hasHealthCondition(intake) || limits.some((value) => !Object.hasOwn(allergens, value.toLowerCase())) ||
    Boolean(intake.otherAllergy.trim() || intake.otherRestriction.trim() || intake.otherPreference.trim()) ||
    foodPreferences.some((value) => !supportedPreferences.includes(value));
  if (needsReview) return { ideas: [], needsReview };

  const excluded = new Set(limits.map((value) => allergens[value.toLowerCase()]));
  if (limits.includes("Frutos do mar")) excluded.add("fish");
  const plantOnly = foodPreferences.some((value) => ["Vegana", "Vegetariana", "Halal", "Kosher"].includes(value));
  const avoidsMeat = foodPreferences.includes("Pescetariana");
  const choices = readIntakeChoices(intake);
  const score = (meal: MealIdea) => meal.tags.reduce((total, tag) => total +
    (choices.budget.selected.includes(tag) ? 3 : 0) +
    (choices.meals.selected.includes(tag) ? 3 : 0) +
    (choices.goal.selected.includes(tag) ? 2 : 0), 0);
  const date = new Date(day + "T12:00:00Z");
  const weekday = (date.getUTCDay() + 6) % 7;
  const week = Math.floor((date.getTime() / 86_400_000 - weekday) / 7);
  const rotation = Number.isFinite(week + weekday) ? week + weekday : 0;
  const ideas = mealTimes.flatMap((time, index) => {
    const candidates = meals.filter((meal) =>
      meal.time === time &&
      (!plantOnly || meal.type === "plant") &&
      (!avoidsMeat || meal.type !== "meat") &&
      !meal.allergens?.some((allergen) => excluded.has(allergen)),
    ).sort((a, b) => score(b) - score(a));
    const options = candidates.slice(0, 7);
    return options.length ? [options[((rotation + index) % options.length + options.length) % options.length]] : [];
  });
  return { ideas, needsReview };
}

export type WorkoutLocation = "home" | "gym" | "outdoors";
export type WorkoutSuggestion = {
  name: string;
  exerciseIds: string[];
  reason: string;
  strengthSets: number;
  strengthRepetitions: number;
  cardioMinutes: number;
  estimatedMinutes: number;
  estimatedMaxMinutes: number;
};

export type WorkoutProfile = ReturnType<typeof getWorkoutProfile>;
const workoutGoals = ["weightLoss", "muscleGain", "maintainWeight", "fitness", "healthyHabits"];

export function getWorkoutProfile(intake?: NutritionIntakeResponses | null) {
  const { goal, movement, accessibility } = readIntakeChoices(intake);
  const places = movement.selected;
  const adjustments = accessibility.selected.filter((answer) => answer !== "undisclosed");
  const firstPlace = places.find((place): place is WorkoutLocation => place === "gym" || place === "home" || place === "outdoors");
  const location = firstPlace ?? "home";
  const primaryGoal = goal.selected.find((answer) => workoutGoals.includes(answer));
  return {
    location,
    primaryGoal,
    beginner: places.includes("starting") || intake?.setup?.status !== "complete",
    needsReview: hasHealthCondition(intake) || places.includes("adaptations") ||
      adjustments.some((answer) => !["stepByStep", "lowImpact"].includes(answer)) ||
      (!adjustments.length && intake?.setup?.accessibilityDisclosure === "yes"),
    lowImpact: adjustments.includes("lowImpact"),
    hasPreferences: intake?.setup?.status === "complete" && (
      places.some((answer) => answer !== "undisclosed") ||
      goal.selected.some((answer) => answer !== "undisclosed") ||
      intake.focus?.includes("workouts") === true
    ),
  };
}

export function makeWorkoutPlan(
  profile: WorkoutProfile,
  name: string,
  exerciseIds: string[],
  reason = "",
): WorkoutSuggestion {
  const lighter = profile.beginner || profile.lowImpact || !profile.hasPreferences;
  const strengthSets = 3;
  const strengthRepetitions = lighter ? 6 : 8;
  const hasStrength = exerciseIds.some((id) => exercises.some((item) => item.id === id && item.kind !== "cardio"));
  const strengthCount = exerciseIds.filter((id) => exercises.some((item) => item.id === id && item.kind !== "cardio")).length;
  const cardioMinutes = hasStrength ? (lighter ? 5 : 10) : (lighter ? 15 : 20);
  const estimatedSeconds = exerciseIds.reduce((total, id) => {
    const exercise = exercises.find((item) => item.id === id);
    if (!exercise) return total;
    if (exercise.kind === "cardio") return total + cardioMinutes * 60;
    const movementSeconds = strengthSets * strengthRepetitions * 3;
    const restSeconds = (strengthSets - 1) * exercise.restSeconds;
    return total + movementSeconds + restSeconds + 75;
  }, hasStrength ? 8 * 60 : 0);
  const calculated = Math.ceil(estimatedSeconds / 300) * 5;
  const estimatedMinutes = strengthCount >= 6 ? Math.max(50, calculated - 10) : calculated;
  const estimatedMaxMinutes = strengthCount >= 6 ? Math.max(60, calculated) : calculated;
  return {
    name, exerciseIds, reason, strengthSets, strengthRepetitions, cardioMinutes,
    estimatedMinutes, estimatedMaxMinutes,
  };
}

export function getWorkoutCardio(location: WorkoutLocation) {
  return location === "gym" ? "bicicleta" : location === "home" ? "marcha-no-lugar" : "caminhada";
}

export function getGroupWorkout(
  profile: WorkoutProfile,
  plan: ReturnType<typeof getPlannedWorkouts>[number],
  cardio?: string,
) {
  const ids = [...plan.exerciseIds];
  if (cardio) ids.push(cardio);
  return makeWorkoutPlan(profile, plan.name, ids);
}

const weeklyWorkouts = [
  { id: null, label: "Movimento leve" },
  { id: "peito-triceps", label: "Treino A" },
  { id: "pernas", label: "Treino B" },
  { id: "costas-biceps", label: "Treino C" },
  { id: null, label: "Movimento leve" },
  { id: "ombros", label: "Treino D" },
  { id: "posteriores", label: "Treino E" },
] as const;

export function getWorkoutSuggestion(profile: WorkoutProfile, location: WorkoutLocation, day: string): WorkoutSuggestion | undefined {
  if (profile.needsReview) return undefined;
  const weekday = new Date(day + "T12:00:00Z").getUTCDay();
  const entry = weeklyWorkouts[weekday] ?? weeklyWorkouts[1];
  const cardio = getWorkoutCardio(location);
  if (!entry.id) {
    return makeWorkoutPlan(profile, entry.label, [cardio],
      "Se quiser se movimentar hoje, faça uma atividade leve no seu ritmo ou use o dia para descansar.");
  }
  const group = getPlannedWorkouts(location).find((plan) => plan.id === entry.id);
  if (!group) return undefined;
  const ids = group.exerciseIds.length === 8
    ? [...group.exerciseIds.slice(0, 3), ...group.exerciseIds.slice(4, 7)]
    : group.exerciseIds;
  const addCardio = profile.primaryGoal === "weightLoss" || profile.primaryGoal === "fitness";
  const reason = addCardio
    ? "Ficha de " + group.group.toLowerCase() + " com cardio leve ao final. Pule o cardio se precisar encurtar o treino."
    : "Ficha de " + group.group.toLowerCase() + ". Organize os dias de treino e descanso conforme a sua rotina.";
  return makeWorkoutPlan(profile, entry.label + " · " + group.name, addCardio ? [...ids, cardio] : ids, reason);
}
