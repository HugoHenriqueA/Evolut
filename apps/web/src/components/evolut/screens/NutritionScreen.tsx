"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, Search, Utensils, X } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import type { Id } from "@app-mobile/backend/convex/_generated/dataModel";
import LocaleNumberInput from "../LocaleNumberInput";

export type NutritionFood = {
  id?: string;
  foodKey: string;
  name: string;
  brand?: string;
  quantityGrams: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

export type NutritionMeal = {
  id: Id<"meals">;
  mealType: string;
  eatenAt: number;
  foods: NutritionFood[];
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

export type NutritionScreenProps = {
  day: string;
  meals: NutritionMeal[];
  foodCatalog: NutritionFood[];
  calorieGoal: number;
  proteinGoal: number;
  busy?: boolean;
  onAddMeal: (meal: {
    name: string;
    day: string;
    grams: number;
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    mealType: string;
  }) => Promise<boolean>;
  onDeleteMeal: (id: Id<"meals">) => void;
  onRepeatMeal: (id: Id<"meals">) => Promise<boolean>;
  onSaveFood: (food: {
    name: string;
    caloriesPer100g: number;
    proteinGramsPer100g: number;
    carbsGramsPer100g: number;
    fatGramsPer100g: number;
  }) => void;
};

type SearchFood = NutritionFood & { source: "catalog" | "MapNutri" | "Open Food Facts" };
const mealsOfDay = [
  "Café da manhã",
  "Lanche da manhã",
  "Almoço",
  "Lanche da tarde",
  "Pré-treino",
  "Pós-treino",
  "Jantar",
  "Ceia",
  "Outra",
];
const format = (value: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value || 0);

function nutrition(item: Record<string, unknown>, source: SearchFood["source"]): SearchFood | null {
  const name = String(
    item.nome ??
      item.name ??
      item.description ??
      item.titulo ??
      item.product_name_pt ??
      item.product_name ??
      "",
  ).trim();
  if (!name) return null;
  const nested =
    item.nutriments && typeof item.nutriments === "object"
      ? (item.nutriments as Record<string, unknown>)
      : item.por_100g && typeof item.por_100g === "object"
        ? (item.por_100g as Record<string, unknown>)
        : item.por100g && typeof item.por100g === "object"
          ? (item.por100g as Record<string, unknown>)
          : item.nutrientes && typeof item.nutrientes === "object"
            ? (item.nutrientes as Record<string, unknown>)
            : {};
  const per100 = (keys: string[]) => {
    for (const key of keys) {
      const value = Number(item[key] ?? nested[key]);
      if (Number.isFinite(value)) return value;
    }
    return 0;
  };
  return {
    foodKey: String(item.slug ?? item.id ?? item.code ?? `${source}:${name.toLowerCase()}`),
    name,
    brand: String(item.marca ?? item.brands ?? "") || undefined,
    quantityGrams: 100,
    calories: per100([
      "energia_kcal",
      "kcal",
      "calorias",
      "energy-kcal_100g",
      "energy-kcal",
      "energy_kcal_100g",
    ]),
    proteinGrams: per100([
      "proteina",
      "proteinas_g",
      "proteina_g",
      "protein_g",
      "protein",
      "proteins_100g",
    ]),
    carbsGrams: per100([
      "carboidratos",
      "carboidratos_g",
      "carboidrato_g",
      "carbohydrate_g",
      "carbs",
      "carbohydrates_100g",
    ]),
    fatGrams: per100([
      "gorduras",
      "gorduras_totais_g",
      "gorduras_g",
      "gordura_g",
      "fat_g",
      "fat",
      "fat_100g",
    ]),
    source,
  };
}

export default function NutritionScreen({
  day,
  meals: todaysMeals,
  foodCatalog,
  calorieGoal,
  proteinGoal,
  busy = false,
  onAddMeal,
  onRepeatMeal,
  onDeleteMeal,
  onSaveFood,
}: NutritionScreenProps) {
  const [historyDay, setHistoryDay] = useState("");
  const selectedDay = historyDay || day;
  const isToday = selectedDay === day;
  const history = useQuery(api.evolut.getMealsOnDay, isToday ? "skip" : { day: selectedDay });
  const loadingHistory = !isToday && history === undefined;
  const meals = isToday ? todaysMeals : (history ?? []);
  const [term, setTerm] = useState("");
  const [remote, setRemote] = useState<SearchFood[]>([]);
  const [selected, setSelected] = useState<SearchFood | NutritionFood | null>(null);
  const [mealType, setMealType] = useState(mealsOfDay[2]);
  const [grams, setGrams] = useState(100);
  const [saving, setSaving] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsMissing, setDetailsMissing] = useState(false);
  const [custom, setCustom] = useState({ name: "", calories: "", protein: "", carbs: "", fat: "" });
  const totals = useMemo(
    () =>
      meals.reduce(
        (sum, meal) => ({
          calories: sum.calories + meal.calories,
          protein: sum.protein + meal.proteinGrams,
          carbs: sum.carbs + meal.carbsGrams,
          fat: sum.fat + meal.fatGrams,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [meals],
  );
  const localFoods = useMemo(
    () =>
      foodCatalog
        .filter((food) =>
          food.name.toLocaleLowerCase("pt-BR").includes(term.trim().toLocaleLowerCase("pt-BR")),
        )
        .slice(0, 6)
        .map((food) => ({ ...food, source: "catalog" as const })),
    [foodCatalog, term],
  );

  useEffect(() => {
    if (!isToday || term.trim().length < 2) {
      setRemote([]);
      setSaving(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSaving(true);
      const results: SearchFood[] = [];
      try {
        const response = await fetch("https://mapanutri.com.br/api/v1/alimentos.json", {
          signal: AbortSignal.timeout(7000),
        });
        if (response.ok) {
          const payload: unknown = await response.json();
          const list = Array.isArray(payload)
            ? payload
            : ((payload as { alimentos?: unknown[] }).alimentos ?? []);
          for (const row of list) {
            if (row && typeof row === "object") {
              const item = row as Record<string, unknown>;
              if (
                String(item.nome ?? "")
                  .toLocaleLowerCase("pt-BR")
                  .includes(term.trim().toLocaleLowerCase("pt-BR"))
              ) {
                const parsed = nutrition(item, "MapNutri");
                if (parsed) results.push(parsed);
              }
            }
            if (results.length === 8) break;
          }
        }
      } catch {
        /* fall back to the public Open Food Facts search */
      }
      if (results.length === 0) {
        try {
          const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
          url.search = new URLSearchParams({
            search_terms: term,
            search_simple: "1",
            action: "process",
            json: "1",
            page_size: "8",
            fields: "product_name,product_name_pt,brands,nutriments,code",
          }).toString();
          const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
          const payload = (await response.json()) as { products?: Record<string, unknown>[] };
          for (const product of payload.products ?? []) {
            const parsed = nutrition(product, "Open Food Facts");
            if (parsed) results.push(parsed);
          }
        } catch {
          /* Keep the local catalog available when offline or blocked by CORS. */
        }
      }
      if (!cancelled) {
        setRemote(results.slice(0, 8));
        setSaving(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isToday, term]);

  const add = async () => {
    if (!selected || grams <= 0 || busy || loadingDetails || detailsMissing) return;
    const ratio = grams / Math.max(1, selected.quantityGrams);
    if (
      await onAddMeal({
        name: selected.name,
        day,
        grams,
        calories: Number((selected.calories * ratio).toFixed(1)),
        proteinGrams: Number((selected.proteinGrams * ratio).toFixed(1)),
        carbsGrams: Number((selected.carbsGrams * ratio).toFixed(1)),
        fatGrams: Number((selected.fatGrams * ratio).toFixed(1)),
        mealType,
      })
    ) {
      setSelected(null);
      setTerm("");
    }
  };
  const chooseFood = async (food: SearchFood) => {
    setSelected(food);
    setDetailsMissing(false);
    const legacySummary =
      food.source === "catalog" &&
      !food.foodKey.startsWith("user:") &&
      food.calories > 0 &&
      food.proteinGrams === 0 &&
      food.carbsGrams === 0 &&
      food.fatGrams === 0;
    if (food.source !== "MapNutri" && !legacySummary) return;
    setLoadingDetails(true);
    try {
      const response = await fetch(
        `https://mapanutri.com.br/api/v1/alimentos/${encodeURIComponent(food.foodKey)}.json`,
        { signal: AbortSignal.timeout(7000) },
      );
      if (!response.ok) throw new Error(`MapNutri HTTP ${response.status}`);
      const details = (await response.json()) as Record<string, unknown>;
      const parsed = nutrition(details, "MapNutri");
      if (!parsed) throw new Error("Dados nutricionais indisponíveis.");
      setSelected((current) => (current?.foodKey === food.foodKey ? parsed : current));
    } catch {
      setDetailsMissing(true);
    } finally {
      setLoadingDetails(false);
    }
  };

  return (
    <div className="ev-nutrition-original">
      <div className="ev-heading">
        <div>
          <div className="ev-eyebrow">NUTRIÇÃO</div>
          <h1>Nutrição</h1>
          <p>Registre suas refeições e consulte o diário por data.</p>
        </div>
        <div className="ev-diary-date">
          <Field label="Data do diário">
            <input
              type="date"
              value={selectedDay}
              max={day}
              onChange={(event) => {
                const value = event.target.value;
                if (!value || (value.length === 10 && value <= day))
                  setHistoryDay(value === day ? "" : value);
              }}
            />
          </Field>
          {!isToday && (
            <button
              type="button"
              className="ev-button ev-button-secondary"
              onClick={() => setHistoryDay("")}
            >
              Voltar para hoje
            </button>
          )}
        </div>
      </div>
      {loadingHistory ? (
        <p role="status">Buscando refeições desse dia…</p>
      ) : (
        <section className="ev-grid ev-macro-grid" aria-label="Resumo nutricional">
          <article className="ev-card">
            <div className="ev-card-title">Calorias</div>
            <div className="ev-macro-value">
              {format(totals.calories)} <small>kcal</small>
            </div>
            <Meter value={totals.calories} goal={calorieGoal} />
            <div className="ev-between">
              <span>Consumidas</span>
              <span>meta {format(calorieGoal)} kcal</span>
            </div>
          </article>
          <article className="ev-card">
            <div className="ev-card-title">Proteína</div>
            <div className="ev-macro-value">
              {format(totals.protein)} <small>g</small>
            </div>
            <Meter value={totals.protein} goal={proteinGoal} />
            <div className="ev-between">
              <span>Consumida</span>
              <span>meta {format(proteinGoal)} g</span>
            </div>
          </article>
          <article className="ev-card">
            <div className="ev-card-title">Carboidratos</div>
            <div className="ev-macro-value">
              {format(totals.carbs)} <small>g</small>
            </div>
          </article>
          <article className="ev-card">
            <div className="ev-card-title">Gorduras</div>
            <div className="ev-macro-value">
              {format(totals.fat)} <small>g</small>
            </div>
          </article>
        </section>
      )}
      {isToday && (
        <section className="ev-card ev-settings-card">
          <div className="ev-section-title">Adicionar refeição</div>
          <div className="ev-form-grid ev-meal-fields">
            <Field label="Refeição">
              <select value={mealType} onChange={(e) => setMealType(e.target.value)}>
                {mealsOfDay.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="Alimento">
              <div className="ev-search">
                <Search size={17} />
                <input
                  value={term}
                  autoComplete="off"
                  placeholder="Ex.: ovo, arroz, frango..."
                  onChange={(e) => {
                    setTerm(e.target.value);
                    setSelected(null);
                  }}
                />
              </div>
            </Field>
          </div>
          {saving && (
            <p className="ev-subtle" role="status">
              Procurando alimentos nas bases públicas…
            </p>
          )}
          {term.trim().length >= 2 && (
            <div className="ev-food-results">
              {[...localFoods, ...remote].slice(0, 10).map((food, index) => (
                <button
                  type="button"
                  className={
                    selected?.foodKey === food.foodKey
                      ? "ev-food-result selected"
                      : "ev-food-result"
                  }
                  key={`${food.source}-${food.foodKey}-${index}`}
                  onClick={() => void chooseFood(food)}
                >
                  <span>
                    <b>{food.name}</b>
                    <small>
                      {food.brand ? `${food.brand} · ` : ""}
                      {format(food.calories)} kcal ·{" "}
                      {food.source === "catalog" ? "seu catálogo" : food.source}
                    </small>
                  </span>
                  <Utensils size={15} />
                </button>
              ))}
              {!saving && localFoods.length === 0 && remote.length === 0 && (
                <p className="ev-empty-inline">
                  Nenhum resultado. Cadastre os valores manualmente.
                </p>
              )}
            </div>
          )}
          {selected && (
            <div className="ev-form-grid">
              <Field label="Quantidade (g)">
                <LocaleNumberInput
                  min={0.1}
                  max={10000}
                  value={grams}
                  onValueChange={(value) => setGrams(Number(value) || 0)}
                />
              </Field>
              <div className="ev-subtle" role="status">
                {loadingDetails
                  ? "Consultando valores nutricionais…"
                  : detailsMissing
                    ? "Os valores estão incompletos. Use o cadastro manual para informar os dados do rótulo."
                    : `${format((selected.calories * grams) / selected.quantityGrams)} kcal · ${format((selected.proteinGrams * grams) / selected.quantityGrams)} g de proteína`}
              </div>
              <button
                type="button"
                className="ev-button"
                disabled={busy || loadingDetails || detailsMissing || grams <= 0}
                onClick={() => void add()}
              >
                Adicionar à refeição
              </button>
              <button
                type="button"
                className="ev-icon-button"
                aria-label="Limpar seleção"
                onClick={() => setSelected(null)}
              >
                <X size={16} />
              </button>
            </div>
          )}
          <details className="ev-custom-food">
            <summary>Cadastrar alimento manualmente</summary>
            <div className="ev-form-grid">
              <Field label="Alimento">
                <input
                  value={custom.name}
                  onChange={(e) => setCustom({ ...custom, name: e.target.value })}
                />
              </Field>
              <Field label="Calorias / 100 g">
                <LocaleNumberInput
                  min={0}
                  value={custom.calories}
                  onValueChange={(value) => setCustom({ ...custom, calories: value })}
                />
              </Field>
              <Field label="Proteína / 100 g">
                <LocaleNumberInput
                  min={0}
                  value={custom.protein}
                  onValueChange={(value) => setCustom({ ...custom, protein: value })}
                />
              </Field>
              <Field label="Carboidratos / 100 g">
                <LocaleNumberInput
                  min={0}
                  value={custom.carbs}
                  onValueChange={(value) => setCustom({ ...custom, carbs: value })}
                />
              </Field>
              <Field label="Gorduras / 100 g">
                <LocaleNumberInput
                  min={0}
                  value={custom.fat}
                  onValueChange={(value) => setCustom({ ...custom, fat: value })}
                />
              </Field>
              <button
                className="ev-button"
                disabled={busy || !custom.name.trim()}
                onClick={() =>
                  onSaveFood({
                    name: custom.name,
                    caloriesPer100g: Number(custom.calories) || 0,
                    proteinGramsPer100g: Number(custom.protein) || 0,
                    carbsGramsPer100g: Number(custom.carbs) || 0,
                    fatGramsPer100g: Number(custom.fat) || 0,
                  })
                }
              >
                Salvar no meu catálogo
              </button>
            </div>
          </details>
        </section>
      )}
      {!loadingHistory && (
        <section className="ev-card">
          <div className="ev-section-title">
            {isToday ? "Refeições de hoje" : "Refeições da data selecionada"}{" "}
            <span>{meals.length}</span>
          </div>
          {isToday && (
            <button className="ev-button ev-button-secondary" type="button" onClick={() => {
              const yesterday = new Date(`${day}T12:00:00Z`);
              yesterday.setUTCDate(yesterday.getUTCDate() - 1);
              setHistoryDay(yesterday.toISOString().slice(0, 10));
            }}>
              Ver refeições de ontem
            </button>
          )}
          {meals.length ? (
            meals.map((meal) => (
              <div className="ev-meal-row" key={meal.id}>
                <span className="ev-iconbox orange">
                  <Utensils size={16} />
                </span>
                <span className="ev-meal-main">
                  <b>{meal.foods.map((food) => food.name).join(", ")}</b>
                  <small>
                    {meal.mealType} ·{" "}
                    {format(meal.foods.reduce((sum, food) => sum + food.quantityGrams, 0))} g ·{" "}
                    {format(meal.proteinGrams)} g proteína
                  </small>
                </span>
                <strong>{format(meal.calories)} kcal</strong>
                <button
                  type="button"
                  className="ev-icon-button"
                  title="Repetir no diário de hoje"
                  aria-label={`Repetir hoje: ${meal.foods.map((food) => food.name).join(", ")}`}
                  disabled={busy || !meal.foods.length}
                  onClick={async () => {
                    if (await onRepeatMeal(meal.id)) setHistoryDay("");
                  }}
                >
                  <Copy size={17} />
                  <span className="ev-repeat-label">Repetir</span>
                </button>
                {isToday && (
                  <button
                    className="ev-icon-button danger"
                    title="Remover refeição"
                    disabled={busy}
                    onClick={() => onDeleteMeal(meal.id)}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            ))
          ) : (
            <div className="ev-empty">
              <Utensils size={20} />
              <b>
                {isToday
                  ? "Nenhuma refeição registrada hoje"
                  : "Nenhuma refeição registrada nessa data"}
              </b>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function Meter({ value, goal }: { value: number; goal: number }) {
  return (
    <div className="ev-meter">
      <span
        className="lime"
        style={{ width: `${goal > 0 ? Math.min(100, (value / goal) * 100) : 0}%` }}
      />
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="ev-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
