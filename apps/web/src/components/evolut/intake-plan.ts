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
  const rotation = Number(day.slice(-2)) || 0;
  const ideas = mealTimes.flatMap((time, index) => {
    const candidates = meals.filter((meal) =>
      meal.time === time &&
      (!plantOnly || meal.type === "plant") &&
      (!avoidsMeat || meal.type !== "meat") &&
      !meal.allergens?.some((allergen) => excluded.has(allergen)),
    ).sort((a, b) => score(b) - score(a));
    const [first] = candidates;
    if (!first) return [];
    const best = candidates.filter((meal) => score(meal) === score(first));
    return best.length ? [best[(rotation + index) % best.length]] : [];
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
  const cardioMinutes = lighter ? 5 : 10;
  const estimatedSeconds = exerciseIds.reduce((total, id) => {
    const exercise = exercises.find((item) => item.id === id);
    if (!exercise) return total;
    if (exercise.kind === "cardio") return total + cardioMinutes * 60;
    const movementSeconds = strengthSets * strengthRepetitions * 3;
    const restSeconds = (strengthSets - 1) * exercise.restSeconds;
    return total + movementSeconds + restSeconds + 30;
  }, 0);
  return {
    name, exerciseIds, reason, strengthSets, strengthRepetitions, cardioMinutes,
    estimatedMinutes: Math.ceil(estimatedSeconds / 300) * 5,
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

const basicRoutines: Record<WorkoutLocation, [string[], string[]]> = {
  gym: [
    ["cadeira-extensora", "remada-baixa", "supino-maquina", "flexora-sentada", "elevacao-lateral", "panturrilha-leg"],
    ["leg-press", "puxada-frontal", "supino-maquina", "mesa-flexora", "voador-inverso", "rosca-martelo"],
  ],
  home: [
    ["sentar-levantar", "flexao-parede", "elevacao-pelvica", "elevacao-w", "panturrilha", "abducao-em-pe"],
    ["agachamento-livre", "flexao-inclinada", "dobradica-livre", "anjo-reverso", "coice", "panturrilha-unilateral"],
  ],
  outdoors: [
    ["agachamento-livre", "dobradica-livre", "flexao-inclinada", "panturrilha", "abducao-em-pe", "flexao-joelho-livre"],
    ["agachamento-livre", "dobradica-livre", "flexao-inclinada", "panturrilha-pausada", "abducao-em-pe", "flexao-joelho-livre"],
  ],
};

export function getWorkoutSuggestion(
  profile: WorkoutProfile,
  location: WorkoutLocation,
  workoutsThisMonth: number,
): WorkoutSuggestion | undefined {
  if (profile.needsReview) return undefined;
  const cardio = getWorkoutCardio(location);
  const strength = basicRoutines[location][workoutsThisMonth % 2] ?? basicRoutines[location][0];
  switch (profile.primaryGoal) {
    case "muscleGain": {
      const groups = getPlannedWorkouts(location).filter((plan) => plan.exerciseIds.length === 8);
      const group = location === "gym" ? groups[workoutsThisMonth % groups.length]
        : location === "home" && workoutsThisMonth % 2 === 0 ? groups.find(({ id }) => id === "peito-triceps")
        : undefined;
      if (group && !profile.lowImpact) {
        const ids = profile.beginner
          ? [...group.exerciseIds.slice(0, 3), ...group.exerciseIds.slice(4, 7)]
          : group.exerciseIds;
        return makeWorkoutPlan(profile, group.name, ids,
          "Você marcou ganho de massa muscular. A sugestão varia conforme os treinos que você registra.");
      }
      return makeWorkoutPlan(profile, "Fortalecimento geral", strength,
        "Você marcou ganho de massa muscular. A ficha reúne movimentos de força adequados ao local escolhido.");
    }
    case "weightLoss":
      return makeWorkoutPlan(profile, "Força e movimento", [...strength, cardio],
        "Você marcou emagrecimento. A ficha combina fortalecimento e atividade em ritmo confortável.");
    case "fitness":
      return makeWorkoutPlan(profile, "Condicionamento e força", [cardio, ...strength],
        "Você marcou condicionamento. Comece em um ritmo em que consiga conversar e depois passe ao fortalecimento.");
    default:
      return makeWorkoutPlan(profile, "Força para o dia a dia", strength,
        profile.hasPreferences ? "Uma ficha de fortalecimento geral para a sua rotina."
          : "Uma ficha de fortalecimento geral. Responda ao questionário para ajustar as próximas sugestões.");
  }
}
