import { Activity, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import LocaleNumberInput from "../LocaleNumberInput";
import WeeklyRecap, { type WeeklyWorkout } from "./WeeklyRecap";
import type { Achievement } from "../Achievements";

export type EvolutionEntry = {
  id: string;
  day: string;
  weightKg: number;
  createdAt: number;
};

export type EvolutionScreenProps = {
  profile: {
    weightKg: number;
    initialWeightKg: number;
    goals: { weightKg: number };
  };
  weightLogs: EvolutionEntry[];
  day: string;
  workouts: WeeklyWorkout[];
  achievements: Achievement[];
  busy: boolean;
  onSave: (weightKg: number) => void;
};

const format = (value: number, decimals = 1) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: decimals }).format(value);

export default function EvolutionScreen({
  profile,
  weightLogs,
  day,
  workouts,
  achievements,
  busy,
  onSave,
}: EvolutionScreenProps) {
  const [weight, setWeight] = useState("");
  const logs = [...weightLogs].sort((a, b) => a.createdAt - b.createdAt);
  const current = profile.weightKg || logs.at(-1)?.weightKg || 0;
  const initial = profile.initialWeightKg || logs[0]?.weightKg || 0;
  const difference = current && initial ? current - initial : 0;
  const goalDistance = current && profile.goals.weightKg ? profile.goals.weightKg - current : 0;
  const goalReached = Boolean(current && profile.goals.weightKg && Math.abs(goalDistance) < 0.05);
  const chartValues = logs.slice(-12);
  const min = Math.min(...chartValues.map((entry) => entry.weightKg), current || 0);
  const max = Math.max(...chartValues.map((entry) => entry.weightKg), current || 0);

  return (
    <>
      <div className="ev-heading">
        <div>
          <div className="ev-eyebrow">CADA PASSO CONTA</div>
          <h1>Evolução</h1>
          <p>Acompanhe seus treinos, conquistas e histórico de peso.</p>
        </div>
        <form
          className="ev-inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = Number(weight.replace(",", "."));
            if (parsed > 0 && Number.isFinite(parsed)) {
              onSave(parsed);
              setWeight("");
            }
          }}
        >
          <LocaleNumberInput
            aria-label="Peso atual em quilogramas"
            placeholder="Peso (kg)"
            min={1}
            max={1000}
            value={weight}
            onValueChange={setWeight}
          />
          <button className="ev-button" disabled={busy || !weight}>
            <Plus size={16} /> Registrar
          </button>
        </form>
      </div>

      <WeeklyRecap day={day} workouts={workouts} achievements={achievements} />

      <div className="ev-grid ev-summary-grid">
        <section className="ev-card">
          <div className="ev-card-title">Peso atual</div>
          <div className="ev-big-number">
            {current ? format(current) : "—"}
            <small> kg</small>
          </div>
          <div className="ev-subtle">
            Meta:{" "}
            {profile.goals.weightKg ? `${format(profile.goals.weightKg)} kg` : "defina em Metas"}
          </div>
        </section>
        <section className="ev-card">
          <div className="ev-card-title">Desde o início</div>
          <div className="ev-big-number">
            {difference ? `${difference > 0 ? "+" : ""}${format(difference)}` : "—"}
            <small> kg</small>
          </div>
          <div className="ev-subtle">
            Peso inicial: {initial ? `${format(initial)} kg` : "não definido"}
          </div>
        </section>
        <section className="ev-card">
          <div className="ev-card-title">Até a meta</div>
          <div className="ev-big-number">
            {goalDistance
              ? `${goalDistance < 0 ? "−" : "+"}${format(Math.abs(goalDistance))}`
              : "—"}
            <small> kg</small>
          </div>
          <div className="ev-subtle">
            {goalReached
              ? "meta alcançada"
              : goalDistance < 0
                ? "para chegar à sua meta"
                : goalDistance > 0
                  ? "para chegar à sua meta"
                  : "defina uma meta de peso"}
          </div>
        </section>
      </div>

      <section className="ev-card ev-chart-card">
        <div className="ev-row-title">
          <div>
            <div className="ev-eyebrow">HISTÓRICO</div>
            <h2>Variação de peso</h2>
          </div>
          <span className="ev-count-pill">{logs.length} registros</span>
        </div>
        {chartValues.length > 1 ? (
          <div className="ev-chart" aria-label="Gráfico do histórico de peso">
            {chartValues.map((entry) => {
              const ratio = max === min ? 0.5 : (entry.weightKg - min) / (max - min);
              return (
                <div className="ev-chart-column" key={entry.id}>
                  <span className="ev-chart-number">{format(entry.weightKg)}</span>
                  <span
                    className="ev-chart-bar"
                    style={{ height: `${Math.max(12, 24 + ratio * 100)}px` }}
                  />
                  <small>
                    {new Date(`${entry.day}T12:00:00`).toLocaleDateString("pt-BR", {
                      day: "numeric",
                      month: "short",
                    })}
                  </small>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="ev-empty">
            <span className="ev-iconbox">
              <Activity size={19} />
            </span>
            <b>
              {chartValues.length
                ? "Mais uma pesagem e seu gráfico ganha forma"
                : "Comece seu histórico"}
            </b>
            <small>Registre seu peso para acompanhar a evolução ao longo do tempo.</small>
          </div>
        )}
      </section>

      <section className="ev-card">
        <div className="ev-section-title">Pesagens recentes</div>
        {logs.length ? (
          [...logs].reverse().map((entry, index) => (
            <div className="ev-list-row" key={entry.id}>
              <span className="ev-iconbox">
                {index === 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              </span>
              <span>
                <b>{format(entry.weightKg)} kg</b>
                <small>
                  {new Date(`${entry.day}T12:00:00`).toLocaleDateString("pt-BR", {
                    dateStyle: "full",
                  })}
                </small>
              </span>
              {index === 0 && <span className="ev-status">Mais recente</span>}
            </div>
          ))
        ) : (
          <p className="ev-empty-inline">Nenhum peso registrado ainda.</p>
        )}
      </section>
    </>
  );
}
