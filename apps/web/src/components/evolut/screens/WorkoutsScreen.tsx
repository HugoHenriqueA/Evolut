"use client";

import { ArrowRight, ChevronDown, Clock3, Dumbbell, ListChecks } from "lucide-react";
import { useState } from "react";
import { exercises, getPlannedWorkouts, type Exercise } from "../data";
import { getWorkoutSuggestion, type getWorkoutProfile, type WorkoutLocation } from "../intake-plan";

export type WorkoutsScreenProps = {
  workoutsThisMonth: number;
  monthlyGoal: number;
  recentWorkouts: Array<{ id: string; name: string; startedAt: number; durationSeconds?: number }>;
  preferences: ReturnType<typeof getWorkoutProfile>;
  onStartWorkout: (exerciseIds: string[], name: string) => void;
  onStartExercise: (exercise: Exercise) => void;
};

export default function WorkoutsScreen({
  workoutsThisMonth,
  monthlyGoal,
  recentWorkouts,
  preferences,
  onStartWorkout,
  onStartExercise,
}: WorkoutsScreenProps) {
  const [equipment, setEquipment] = useState(
    preferences.location === "home" || preferences.location === "outdoors" ? "bodyweight" : "all",
  );
  const [location, setLocation] = useState(preferences.location);
  const [includeCardio, setIncludeCardio] = useState(false);
  const plans = getPlannedWorkouts(location);
  const cardioId = location === "gym" ? "bicicleta" : "caminhada";
  const suggested = getWorkoutSuggestion(preferences, location, workoutsThisMonth);
  const library = exercises.filter(
    (exercise) =>
      equipment === "all" ||
      (equipment === "bodyweight") === (exercise.equipment === "Peso corporal"),
  );
  return (
    <div className="ev-original-workouts">
      <header className="ev-workouts-welcome">
        <span className="ev-eyebrow">SEU TREINO</span>
        <h1>Treinos</h1>
        <p>Escolha uma sessão para começar.</p>
      </header>
      {preferences.needsReview && (
        <p className="ev-diary-note">
          Para a sua rotina, use a biblioteca para registrar as atividades que você já recebeu
          orientação para fazer.
        </p>
      )}
      <section className="ev-card ev-workout-progress">
        <div>
          <span className="ev-eyebrow">CONSISTÊNCIA</span>
          <h2>
            {workoutsThisMonth} treino{workoutsThisMonth === 1 ? "" : "s"} este mês
          </h2>
          <p>Meta mensal: {monthlyGoal || "a definir"}</p>
        </div>
        <span className="ev-count-pill">
          {monthlyGoal
            ? `${Math.min(100, Math.round((workoutsThisMonth / monthlyGoal) * 100))}%`
            : "—"}
        </span>
      </section>
      {!preferences.needsReview && (
        <section className="ev-original-section">
          <div className="ev-row-title">
            <div>
              <span className="ev-eyebrow">PLANEJADOS</span>
              <h2>Meus treinos</h2>
            </div>
          </div>
          <div className="ev-workout-options">
            <label className="ev-field">
              <span>Local do treino</span>
              <select value={location} onChange={(event) => setLocation(event.target.value as WorkoutLocation)}>
                <option value="home">Em casa</option>
                <option value="gym">Academia</option>
                <option value="outdoors">Ao ar livre</option>
              </select>
            </label>
            <label className="ev-cardio-option">
              <input type="checkbox" checked={includeCardio} onChange={(event) => setIncludeCardio(event.target.checked)} />
              Incluir {location === "gym" ? "bicicleta" : "caminhada"} nos treinos por grupo
            </label>
          </div>
          {suggested && (
            <article className="ev-card ev-planned-card ev-suggested-workout">
              <div>
                <span className="ev-eyebrow">SUGESTÃO PARA VOCÊ</span>
                <h3>{suggested.name}</h3>
                <p>{suggested.reason}</p>
              </div>
              <ul>
                {suggested.exerciseIds.map((id) => <li key={id}>{exercises.find((exercise) => exercise.id === id)?.name}</li>)}
              </ul>
              <button className="ev-button" onClick={() => onStartWorkout(suggested.exerciseIds, suggested.name)}>
                Começar treino sugerido <ArrowRight size={16} />
              </button>
            </article>
          )}
          <p className="ev-diary-note">
            As sessões são sugestões. Comece com menos séries se precisar e ajuste os movimentos
            às suas condições e orientações profissionais.
          </p>
          {["Superiores", "Inferiores"].map((group) => (
            <section key={group} className="ev-workout-group">
              <h3>{group}</h3>
              <div className="ev-planned-grid">
                {plans
                  .filter((workout) => workout.group === group)
                  .map((workout) => (
                    <article className="ev-card ev-planned-card" key={workout.id}>
                      <div className="ev-row-title">
                        <div>
                          <span className="ev-eyebrow">TREINO</span>
                          <h3>{workout.name}</h3>
                        </div>
                        <span className="ev-iconbox">
                          <Dumbbell size={18} />
                        </span>
                      </div>
                      <div className="ev-planned-meta">
                        <span>
                          <ListChecks size={14} />
                          {workout.exerciseIds.length + Number(includeCardio)} exercícios
                        </span>
                        <span>
                          <Clock3 size={14} />~{workout.duration + (includeCardio ? 10 : 0)} min
                        </span>
                      </div>
                      <details>
                        <summary>Ver exercícios <ChevronDown size={16} aria-hidden="true" /></summary>
                        <ul>
                          {workout.exerciseIds.map((id, index) => {
                            const exercise = exercises.find((item) => item.id === id);
                            return <li key={id}><span>{String(index + 1).padStart(2, "0")}</span>{exercise?.name ?? id}</li>;
                          })}
                          {includeCardio && <li>{exercises.find((item) => item.id === cardioId)?.name}</li>}
                        </ul>
                      </details>
                      <button
                        className="ev-button"
                        onClick={() => onStartWorkout(
                          includeCardio ? [...workout.exerciseIds, cardioId] : workout.exerciseIds,
                          workout.name,
                        )}
                      >
                        Começar treino <ArrowRight size={16} />
                      </button>
                    </article>
                  ))}
              </div>
            </section>
          ))}
        </section>
      )}
      <section className="ev-original-section">
        <div className="ev-row-title">
          <div>
            <span className="ev-eyebrow">EXERCÍCIOS</span>
            <h2>Biblioteca</h2>
          </div>
          <label className="ev-field">
            <span>Equipamento</span>
            <select value={equipment} onChange={(event) => setEquipment(event.target.value)}>
              <option value="all">Todos</option>
              <option value="bodyweight">Sem equipamento</option>
              <option value="equipment">Com equipamento</option>
            </select>
          </label>
        </div>
        <div className="ev-exercise-grid">
          {library.map((item) => (
            <article className="ev-card ev-exercise" key={item.id}>
              <span className="ev-iconbox">
                <Dumbbell size={17} />
              </span>
              <span className="ev-eyebrow">{item.muscleGroup}</span>
              <h3>{item.name}</h3>
              <p>{item.equipment}</p>
              <button className="ev-text-button" onClick={() => onStartExercise(item)}>
                Iniciar este exercício <ArrowRight size={14} />
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="ev-card ev-history-card">
        <div className="ev-row-title">
          <div>
            <span className="ev-eyebrow">REGISTROS</span>
            <h2>Histórico recente</h2>
          </div>
          <span className="ev-count-pill">{recentWorkouts.length}</span>
        </div>
        {recentWorkouts.length ? (
          recentWorkouts.map((item) => (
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
              <span className="ev-status">Concluído</span>
            </div>
          ))
        ) : (
          <p className="ev-empty-inline">As sessões salvas aparecerão aqui.</p>
        )}
      </section>
      <style>{`.ev-original-workouts .ev-workouts-welcome{margin:4px 0 26px}.ev-original-workouts .ev-workouts-welcome h1{font-size:32px;margin:8px 0}.ev-original-workouts .ev-workouts-welcome p{color:var(--muted);font-size:12px}.ev-original-section{margin:28px 0}.ev-original-section h2,.ev-history-card h2{margin:4px 0 0;font-size:18px}.ev-planned-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.ev-planned-card{padding:18px}.ev-planned-card h3{font-size:17px;margin:5px 0}.ev-planned-meta{display:flex;gap:18px;color:var(--muted);font-size:11px;margin:18px 0}.ev-planned-meta span{display:flex;gap:6px;align-items:center}.ev-planned-card>.ev-button{width:100%;justify-content:space-between}.ev-planned-card details{margin-top:13px;color:var(--muted);font-size:11px}.ev-planned-card summary{cursor:pointer}.ev-planned-card ul{padding-left:18px;line-height:1.9}.ev-original-workouts .ev-exercise-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.ev-original-workouts .ev-exercise{display:grid;grid-template-columns:32px 1fr;align-items:center;gap:0 10px}.ev-original-workouts .ev-exercise .ev-iconbox{grid-row:span 2}.ev-original-workouts .ev-exercise .ev-eyebrow{align-self:end}.ev-original-workouts .ev-exercise h3,.ev-original-workouts .ev-exercise p,.ev-original-workouts .ev-exercise .ev-text-button{grid-column:1/-1}.ev-original-workouts .ev-exercise h3{margin:13px 0 4px}.ev-original-workouts .ev-exercise p{margin:0}.ev-original-workouts .ev-exercise .ev-text-button{padding:12px 0 0}.ev-original-workouts .ev-workout-progress{margin-bottom:4px}@media(max-width:900px){.ev-planned-grid{grid-template-columns:1fr 1fr}.ev-original-workouts .ev-exercise-grid{grid-template-columns:1fr 1fr}}@media(max-width:600px){.ev-planned-grid,.ev-original-workouts .ev-exercise-grid{grid-template-columns:1fr}.ev-original-workouts .ev-workouts-welcome h1{font-size:28px}}`}</style>
    </div>
  );
}
