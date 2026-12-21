"use client";

import { ArrowRight, Dumbbell } from "lucide-react";
import { useState } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@app-mobile/backend/convex/_generated/api";
import { exercises, getPlannedWorkouts } from "../data";
import { exerciseIllustrations } from "../exercise-illustrations";
import { getWorkoutSuggestion, getGroupWorkout, getWorkoutCardio, makeWorkoutPlan, type WorkoutProfile, type WorkoutLocation, type WorkoutSuggestion } from "../intake-plan";

type WorkoutHistoryEntry = FunctionReturnType<typeof api.evolut.getDashboard>["workouts"][number];

export type WorkoutsScreenProps = {
  day: string;
  workoutsThisMonth: number;
  monthlyGoal: number;
  recentWorkouts: WorkoutHistoryEntry[];
  preferences: WorkoutProfile;
  onPreview: (plan: WorkoutSuggestion) => void;
  onResume?: (workout: WorkoutHistoryEntry) => void;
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
  day, workoutsThisMonth, monthlyGoal, recentWorkouts, preferences, onPreview, onResume, onPreferences,
}: WorkoutsScreenProps) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("suggested");
  const [location, setLocation] = useState(preferences.location);
  const [equipment, setEquipment] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [includeCardio, setIncludeCardio] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(libraryPageSize);
  const suggestion = getWorkoutSuggestion(preferences, location, day);
  const cardioId = getWorkoutCardio(location);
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
              <span className="ev-eyebrow">TREINO SUGERIDO PARA HOJE</span>
              <h2 id="workout-suggestion">{suggestion.name}</h2>
              <p>{suggestion.reason}</p>
              {locationPicker}
              <p className="ev-workout-dose">
                {suggestion.exerciseIds.length === 1
                  ? "1 atividade · " + suggestion.cardioMinutes + " min"
                  : suggestion.exerciseIds.length + " exercícios · " + suggestion.strengthSets + " séries por exercício de força"}
              </p>
              <button type="button" className="ev-button" onClick={() => onPreview(suggestion)}>
                Ver treino do dia <ArrowRight size={16} />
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
            const workout = getGroupWorkout(preferences, plan, includeCardio ? cardioId : undefined);
            return (
              <div className="ev-workouts-plan-row" key={plan.id}>
                <div><b>{plan.name}</b><small>{workout.exerciseIds.length} exercícios · {workout.strengthSets} séries por exercício de força</small></div>
                <button className="ev-button ev-button-secondary" type="button" onClick={() => onPreview(workout)} aria-label={`Ver treino: ${plan.name}`}>
                  Ver treino
                </button>
              </div>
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
                <button type="button" className="ev-button ev-button-secondary" onClick={() => onPreview(makeWorkoutPlan(preferences, exercise.name, [exercise.id]))} aria-label={`Abrir exercício: ${exercise.name}`}>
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
          <WorkoutHistory recentWorkouts={recentWorkouts.slice(0, historyLimit)} onResume={onResume}
            onRepeat={(ids, name) => onPreview(makeWorkoutPlan(preferences, name, ids))} />
          {recentWorkouts.length > historyLimit && (
            <button className="ev-button ev-button-secondary" type="button" onClick={() => setHistoryLimit(historyLimit + libraryPageSize)}>Ver mais treinos</button>
          )}
        </>
      )}
    </div>
  );
}

export function WorkoutHistory({ recentWorkouts, onRepeat, onResume }: Pick<WorkoutsScreenProps, "recentWorkouts" | "onResume"> & {
  onRepeat?: (exerciseIds: string[], name: string) => void;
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
            const canResume = !item.completed && onResume && item.exercises.length > 0 &&
              item.exercises.every((row) => row.sets.length && findExercise(row.exerciseId));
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
                    : item.completed ? "concluído" : "incompleto"}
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
              ) : canResume ? (
                <button type="button" className="ev-button ev-button-secondary" onClick={() => onResume(item)}
                  aria-label={`Continuar treino: ${item.name}`}>Continuar</button>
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
