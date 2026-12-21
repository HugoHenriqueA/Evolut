"use client";

import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { exercises } from "../data";
import { ExerciseTechnique } from "../ExerciseDemonstration";
import type { WorkoutSuggestion } from "../intake-plan";

export default function WorkoutPreview({ plan, onClose, onStart }: {
  plan: WorkoutSuggestion;
  onClose: () => void;
  onStart: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [openGuide, setOpenGuide] = useState<string | null>(null);
  const rows = plan.exerciseIds.flatMap((id) => exercises.find((item) => item.id === id) ?? []);
  const groups = new Map<string, number>();
  for (const exercise of rows) {
    if (exercise.kind === "cardio") continue;
    groups.set(exercise.muscleGroup, (groups.get(exercise.muscleGroup) ?? 0) + 1);
  }
  const breakdown = [...groups].map(([group, count]) => `${count} de ${group.toLocaleLowerCase("pt-BR")}`).join(" · ");

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      className="ev-workout-sheet"
      ref={dialog}
      aria-labelledby="workout-preview-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="ev-workout-sheet-header">
        <button type="button" className="ev-icon-button" onClick={onClose} aria-label="Voltar">
          <ArrowLeft size={20} />
        </button>
        <div>
          <span>Ficha de treino</span>
          <h2 id="workout-preview-title">{plan.name}</h2>
        </div>
      </header>
      <div className="ev-workout-sheet-body">
        {plan.estimatedMinutes > 0 && <p><strong>Tempo estimado:</strong> {plan.estimatedMinutes === plan.estimatedMaxMinutes ? "Cerca de " + plan.estimatedMinutes : plan.estimatedMinutes + " a " + plan.estimatedMaxMinutes} min</p>}
        {breakdown && <p><strong>{breakdown}</strong></p>}
        {plan.reason && <p>{plan.reason}</p>}
        <p>Toque em um exercício para ver a execução. Use uma carga confortável, faça pausas e pare se sentir dor.</p>
        {rows.map((exercise) => (
          <details
            key={exercise.id}
            className="ev-exercise-instructions"
            name="workout-preview-guide"
            onToggle={(event) => {
              if (event.currentTarget.open) setOpenGuide(exercise.id);
              else setOpenGuide((current) => current === exercise.id ? null : current);
            }}
          >
            <summary>
              <span>
                <strong>{exercise.name}</strong>
                <small>{exercise.muscleGroup} · {exercise.kind === "cardio" ? `${plan.cardioMinutes} min`
                  : `${plan.strengthSets} séries de ${plan.strengthRepetitions} repetições`}</small>
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            {openGuide === exercise.id && <ExerciseTechnique exercise={exercise} />}
          </details>
        ))}
      </div>
      <footer className="ev-workout-sheet-footer">
        <button type="button" className="ev-button" onClick={onStart} disabled={!rows.length}>
          Iniciar treino <ArrowRight size={17} />
        </button>
      </footer>
    </dialog>
  );
}
