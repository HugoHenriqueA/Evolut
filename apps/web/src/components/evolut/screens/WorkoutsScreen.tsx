"use client";

import { ArrowRight, ChevronDown, Dumbbell } from "lucide-react";
import { useState } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@app-mobile/backend/convex/_generated/api";
import { exercises, getPlannedWorkouts, type Exercise } from "../data";
import { exerciseIllustrations } from "../exercise-illustrations";
import { getWorkoutSuggestion, type getWorkoutProfile, type WorkoutLocation, type WorkoutSuggestion } from "../intake-plan";

export type WorkoutsScreenProps = {
  workoutsThisMonth: number;
  monthlyGoal: number;
  recentWorkouts: FunctionReturnType<typeof api.evolut.getDashboard>["workouts"];
  preferences: ReturnType<typeof getWorkoutProfile>;
  onStartWorkout: (exerciseIds: string[], name: string) => void;
  onStartSuggestion: (suggestion: WorkoutSuggestion) => void;
  onStartExercise: (exercise: Exercise) => void;
  onPreferences: () => void;
};

const tabs = [
  ["suggested", "Para você"],
  ["plans", "Por grupo"],
  ["library", "Exercícios"],
  ["history", "Histórico"],
] as const;
const libraryPageSize = 6;
const findExercise = (id: string) => exercises.find((exercise) => exercise.id === id);
const searchKey = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export default function WorkoutsScreen({
  workoutsThisMonth, monthlyGoal, recentWorkouts, preferences, onStartWorkout,
  onStartSuggestion, onStartExercise, onPreferences,
}: WorkoutsScreenProps) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("suggested");
  const [location, setLocation] = useState(preferences.location);
  const [equipment, setEquipment] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [includeCardio, setIncludeCardio] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(libraryPageSize);
  const suggestion = getWorkoutSuggestion(preferences, location, workoutsThisMonth);
  const cardioId = location === "gym" ? "bicicleta" : location === "home" ? "marcha-no-lugar" : "caminhada";
  const query = searchKey(search);
  const library = exercises.filter(
    (exercise) =>
      searchKey(`${exercise.name} ${exercise.muscleGroup} ${exercise.equipment}`).includes(query) &&
      (equipment === "all" || (equipment === "bodyweight") === (exercise.equipment === "Peso corporal")),
  );
  const locationPicker = (
    <label className="ev-field ev-workouts-location">
      <span>Onde você vai treinar?</span>
      <select value={location} onChange={(event) => setLocation(event.target.value as WorkoutLocation)}>
        <option value="home">Em casa</option>
        <option value="gym">Na academia</option>
        <option value="outdoors">Ao ar livre</option>
      </select>
    </label>
  );

  return (
    <div className="ev-workouts-view">
      <header className="ev-heading">
        <div>
          <h1>Treinos</h1>
          <p>{workoutsThisMonth} {workoutsThisMonth === 1 ? "treino" : "treinos"} este mês
            {monthlyGoal > 0 && ` · Meta: ${monthlyGoal}`}</p>
        </div>
      </header>
      <nav className="ev-workouts-tabs" aria-label="Áreas de treinos">
        {tabs.filter(([id]) => id !== "plans" || !preferences.needsReview).map(([id, label]) => (
          <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {tab === "suggested" && (
        <section className="ev-card ev-workouts-recommendation" aria-labelledby="workout-suggestion">
          {suggestion ? (
            <>
              <h2 id="workout-suggestion">{suggestion.name}</h2>
              <p>{suggestion.reason}</p>
              {locationPicker}
              <ol className="ev-workout-preview-list">
                {suggestion.exerciseIds.map((id) => {
                  const exercise = findExercise(id);
                  if (!exercise) return null;
                  const series = suggestion.strengthSets === 1 ? "1 série" : `${suggestion.strengthSets} séries`;
                  return (
                    <li key={id}>
                      <b>{exercise.name}</b>
                      <span>{exercise.kind === "cardio" ? `${suggestion.cardioMinutes} min`
                        : `${series} de ${suggestion.strengthRepetitions} repetições`}</span>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className="ev-button" onClick={() => onStartSuggestion(suggestion)}>
                Começar treino <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <>
              <h2 id="workout-suggestion">Escolha movimentos conhecidos</h2>
              <p>Suas respostas indicam que o treino pode precisar de orientação individual. Use a biblioteca para registrar movimentos que você já recebeu orientação para fazer.</p>
              <button type="button" className="ev-button" onClick={() => setTab("library")}>Abrir exercícios</button>
            </>
          )}
          <button type="button" className="ev-button ev-button-secondary" onClick={onPreferences}>
            {preferences.hasPreferences ? "Ajustar minhas respostas" : "Responder questionário"}
          </button>
        </section>
      )}

      {tab === "plans" && !preferences.needsReview && (
        <section className="ev-card ev-workouts-plans" aria-labelledby="workout-plans">
          <h2 id="workout-plans">Treinos por grupo muscular</h2>
          <p>Explore outras sessões quando quiser variar o treino.</p>
          {locationPicker}
          <label className="ev-cardio-option">
            <input type="checkbox" checked={includeCardio} onChange={(event) => setIncludeCardio(event.target.checked)} />
            Incluir {findExercise(cardioId)?.name.toLowerCase()} ao final
          </label>
          {getPlannedWorkouts(location).map((plan) => {
            const ids = includeCardio ? [...plan.exerciseIds, cardioId] : plan.exerciseIds;
            return (
              <details key={plan.id}>
                <summary><b>{plan.name}</b> <span>{ids.length} exercícios</span><ChevronDown size={16} aria-hidden="true" /></summary>
                <ul>{ids.map((id) => <li key={id}>{findExercise(id)?.name}</li>)}</ul>
                <button className="ev-button" type="button" onClick={() => onStartWorkout(ids, plan.name)}>
                  Começar sessão <ArrowRight size={16} />
                </button>
              </details>
            );
          })}
        </section>
      )}

      {tab === "library" && (
        <section className="ev-card ev-workouts-library" aria-labelledby="workout-library">
          <h2 id="workout-library">Biblioteca de exercícios</h2>
          <div className="ev-workouts-filters">
            <label className="ev-field">
              <span>Buscar exercício</span>
              <input type="search" value={search} placeholder="Nome ou grupo muscular" onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }} />
            </label>
            <label className="ev-field">
              <span>Equipamento</span>
              <select value={equipment} onChange={(event) => {
                setEquipment(event.target.value);
                setPage(0);
              }}>
                <option value="all">Todos</option>
                <option value="bodyweight">Sem equipamento</option>
                <option value="equipment">Com equipamento</option>
              </select>
            </label>
          </div>
          {library.length === 0 && <p role="status">Nenhum exercício encontrado.</p>}
          <ul className="ev-workouts-library-list">
            {library.slice(page * libraryPageSize, (page + 1) * libraryPageSize).map((exercise) => (
              <li key={exercise.id}>
                <div><b>{exercise.name}</b><small>{exercise.muscleGroup} · {exercise.equipment}</small></div>
                <button type="button" className="ev-button ev-button-secondary" onClick={() => onStartExercise(exercise)} aria-label={`Abrir exercício: ${exercise.name}`}>
                  {exerciseIllustrations[exercise.id] ? "Ver execução" : "Ver exercício"}
                </button>
              </li>
            ))}
          </ul>
          {library.length > libraryPageSize && (
            <div className="ev-workouts-pagination">
              <button type="button" className="ev-button ev-button-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</button>
              <span aria-live="polite">{page + 1} de {Math.ceil(library.length / libraryPageSize)}</span>
              <button type="button" className="ev-button ev-button-secondary" disabled={(page + 1) * libraryPageSize >= library.length} onClick={() => setPage(page + 1)}>Próxima</button>
            </div>
          )}
        </section>
      )}

      {tab === "history" && (
        <>
          <WorkoutHistory recentWorkouts={recentWorkouts.slice(0, historyLimit)} onRepeat={onStartWorkout} />
          {recentWorkouts.length > historyLimit && (
            <button className="ev-button ev-button-secondary" type="button" onClick={() => setHistoryLimit(historyLimit + libraryPageSize)}>Ver mais treinos</button>
          )}
        </>
      )}
    </div>
  );
}

export function WorkoutHistory({ recentWorkouts, onRepeat }: Pick<WorkoutsScreenProps, "recentWorkouts"> & {
  onRepeat?: WorkoutsScreenProps["onStartWorkout"];
}) {
  return (
      <section className="ev-card ev-history-card">
        <div className="ev-row-title">
          <div>
            <span className="ev-eyebrow">REGISTROS</span>
            <h2>Histórico recente</h2>
          </div>
          <span className="ev-count-pill">{recentWorkouts.length}</span>
        </div>
        {recentWorkouts.length ? (
          recentWorkouts.map((item) => {
            const repeatable = [...new Set(item.exercises
              .filter((row) => row.sets.some((set) => set.completed) && exercises.some(({ id }) => id === row.exerciseId))
              .map(({ exerciseId }) => exerciseId))];
            return (
            <div className="ev-list-row" key={item.id}>
              <span className="ev-iconbox">
                <Dumbbell size={16} />
              </span>
              <span>
                <b>{item.name}</b>
                <small>
                  {new Date(item.startedAt).toLocaleString("pt-BR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}{" "}
                  ·{" "}
                  {item.durationSeconds
                    ? `${Math.round(item.durationSeconds / 60)} min`
                    : "concluído"}
                </small>
              </span>
              {onRepeat && item.completed && repeatable.length > 0 ? (
                <button
                  type="button"
                  className="ev-button ev-button-secondary"
                  onClick={() => onRepeat(repeatable, item.name)}
                  aria-label={`Repetir treino: ${item.name}`}
                >
                  Repetir
                </button>
              ) : <span className="ev-status">{item.completed ? "Concluído" : "Incompleto"}</span>}
            </div>
            );
          })
        ) : (
          <p className="ev-empty-inline">As sessões salvas aparecerão aqui.</p>
        )}
      </section>
  );
}
