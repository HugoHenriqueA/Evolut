"use client";

import { ArrowRight, Clock3, Dumbbell, ListChecks, Plus } from "lucide-react";
import { exercises, type Exercise } from "../data";

const plannedWorkouts = [
  { id: "peito-triceps", name: "Peito + Tríceps", duration: 45, exerciseIds: ["supino-reto", "supino-inclinado", "crucifixo-maquina", "triceps-pulley"] },
  { id: "costas-biceps", name: "Costas + Bíceps", duration: 45, exerciseIds: ["puxada-frontal", "remada-baixa", "remada-alta", "rosca-direta", "rosca-martelo"] },
  { id: "pernas", name: "Pernas", duration: 55, exerciseIds: ["agachamento", "leg-press", "cadeira-extensora"] },
];

export type WorkoutsScreenProps = {
  workoutsThisMonth: number;
  monthlyGoal: number;
  recentWorkouts: Array<{ id: string; name: string; startedAt: number; durationSeconds?: number }>;
  onStartWorkout: (exerciseIds: string[]) => void;
  onStartExercise: (exercise: Exercise) => void;
};

export default function WorkoutsScreen({ workoutsThisMonth, monthlyGoal, recentWorkouts, onStartWorkout, onStartExercise }: WorkoutsScreenProps) {
  return <div className="ev-original-workouts">
    <header className="ev-workouts-welcome"><span className="ev-eyebrow">SEU TREINO</span><h1>Treinos</h1><p>Escolha uma sessão para começar.</p></header>
    <section className="ev-card ev-workout-progress"><div><span className="ev-eyebrow">CONSISTÊNCIA</span><h2>{workoutsThisMonth} treino{workoutsThisMonth === 1 ? "" : "s"} este mês</h2><p>Meta mensal: {monthlyGoal || "a definir"}</p></div><span className="ev-count-pill">{monthlyGoal ? `${Math.min(100, Math.round(workoutsThisMonth / monthlyGoal * 100))}%` : "—"}</span></section>
    <section className="ev-original-section"><div className="ev-row-title"><div><span className="ev-eyebrow">PLANEJADOS</span><h2>Meus treinos</h2></div><button className="ev-text-button" onClick={() => onStartWorkout(exercises.map((item) => item.id))}><Plus size={15}/> Novo</button></div>
      <div className="ev-planned-grid">{plannedWorkouts.map((workout) => <article className="ev-card ev-planned-card" key={workout.id}><div className="ev-row-title"><div><span className="ev-eyebrow">TREINO</span><h3>{workout.name}</h3></div><span className="ev-iconbox"><Dumbbell size={18}/></span></div><div className="ev-planned-meta"><span><ListChecks size={14}/>{workout.exerciseIds.length} exercícios</span><span><Clock3 size={14}/>~{workout.duration} min</span></div><button className="ev-button" onClick={() => onStartWorkout(workout.exerciseIds)}>COMEÇAR TREINO <ArrowRight size={16}/></button><details><summary>Ver exercícios</summary><ul>{workout.exerciseIds.map((id) => <li key={id}>{exercises.find((item) => item.id === id)?.name ?? id}</li>)}</ul></details></article>)}</div>
    </section>
    <section className="ev-original-section"><div className="ev-row-title"><div><span className="ev-eyebrow">EXERCÍCIOS</span><h2>Biblioteca</h2></div><span className="ev-count-pill">{exercises.length} exercícios</span></div><div className="ev-exercise-grid">{exercises.map((item) => <article className="ev-card ev-exercise" key={item.id}><span className="ev-iconbox"><Dumbbell size={17}/></span><span className="ev-eyebrow">{item.muscleGroup}</span><h3>{item.name}</h3><p>{item.equipment}</p><button className="ev-text-button" onClick={() => onStartExercise(item)}>Iniciar este exercício <ArrowRight size={14}/></button></article>)}</div></section>
    <section className="ev-card ev-history-card"><div className="ev-row-title"><div><span className="ev-eyebrow">REGISTROS</span><h2>Histórico recente</h2></div><span className="ev-count-pill">{recentWorkouts.length}</span></div>{recentWorkouts.length ? recentWorkouts.map((item) => <div className="ev-list-row" key={item.id}><span className="ev-iconbox"><Dumbbell size={16}/></span><span><b>{item.name}</b><small>{new Date(item.startedAt).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })} · {item.durationSeconds ? `${Math.round(item.durationSeconds / 60)} min` : "concluído"}</small></span><span className="ev-status">Concluído</span></div>) : <p className="ev-empty-inline">As sessões salvas aparecerão aqui.</p>}</section>
    <style>{`.ev-original-workouts .ev-workouts-welcome{margin:4px 0 26px}.ev-original-workouts .ev-workouts-welcome h1{font-size:32px;margin:8px 0}.ev-original-workouts .ev-workouts-welcome p{color:var(--muted);font-size:12px}.ev-original-section{margin:28px 0}.ev-original-section h2,.ev-history-card h2{margin:4px 0 0;font-size:18px}.ev-planned-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.ev-planned-card{padding:18px}.ev-planned-card h3{font-size:17px;margin:5px 0}.ev-planned-meta{display:flex;gap:18px;color:var(--muted);font-size:11px;margin:18px 0}.ev-planned-meta span{display:flex;gap:6px;align-items:center}.ev-planned-card>.ev-button{width:100%;justify-content:space-between}.ev-planned-card details{margin-top:13px;color:var(--muted);font-size:11px}.ev-planned-card summary{cursor:pointer}.ev-planned-card ul{padding-left:18px;line-height:1.9}.ev-original-workouts .ev-exercise-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.ev-original-workouts .ev-exercise{display:grid;grid-template-columns:32px 1fr;align-items:center;gap:0 10px}.ev-original-workouts .ev-exercise .ev-iconbox{grid-row:span 2}.ev-original-workouts .ev-exercise .ev-eyebrow{align-self:end}.ev-original-workouts .ev-exercise h3,.ev-original-workouts .ev-exercise p,.ev-original-workouts .ev-exercise .ev-text-button{grid-column:1/-1}.ev-original-workouts .ev-exercise h3{margin:13px 0 4px}.ev-original-workouts .ev-exercise p{margin:0}.ev-original-workouts .ev-exercise .ev-text-button{padding:12px 0 0}.ev-original-workouts .ev-workout-progress{margin-bottom:4px}@media(max-width:900px){.ev-planned-grid{grid-template-columns:1fr 1fr}.ev-original-workouts .ev-exercise-grid{grid-template-columns:1fr 1fr}}@media(max-width:600px){.ev-planned-grid,.ev-original-workouts .ev-exercise-grid{grid-template-columns:1fr}.ev-original-workouts .ev-workouts-welcome h1{font-size:28px}}`}</style>
  </div>;
}
