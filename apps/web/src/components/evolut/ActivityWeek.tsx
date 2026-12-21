import { useQuery } from "convex/react";
import { ArrowRight, Check } from "lucide-react";
import { api } from "@app-mobile/backend/convex/_generated/api";

const dayLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export const dayKey = (date: Date) => date.toISOString().slice(0, 10);

export function weekDates(day: string, previousWeek = false) {
  const start = new Date(day + "T12:00:00Z");
  start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7 - (previousWeek ? 7 : 0));
  return Array.from({ length: 7 }, (_, index) => new Date(start.getTime() + index * 86_400_000));
}

export function ActivityWeek({ day, dates, activeDays }: {
  day: string;
  dates: Date[];
  activeDays: string[];
}) {
  return (
    <ol className="ev-activity-week" aria-label="Dias com atividade">
      {dates.map((date, index) => {
        const key = dayKey(date);
        const active = activeDays.includes(key);
        const status = active ? "com atividade" : key > day ? "próximo dia" : "sem atividade registrada";
        return (
          <li key={key} aria-current={key === day ? "date" : undefined}>
            <span className="ev-activity-day-label" aria-hidden="true">{weekdays[index]}</span>
            <span className={active ? "ev-activity-day is-active" : "ev-activity-day"} aria-hidden="true">
              {active ? <Check size={15} strokeWidth={2.7} /> : date.getUTCDate()}
            </span>
            <span className="ev-activity-sr">{dayLabel.format(date)}, {status}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function HomeActivityWeek({ day, onDetails }: { day: string; onDetails: () => void }) {
  const dates = weekDates(day);
  const activity = useQuery(api.evolut.getWeeklyActivity, { startDay: dayKey(dates[0]), endDay: day });
  const activeDays = activity?.activeDays;
  return (
    <section className="ev-card ev-home-activity" aria-labelledby="home-activity-heading">
      <div className="ev-row-title">
        <div>
          <h2 id="home-activity-heading">Sua semana em movimento</h2>
          <p>{activeDays ? (activeDays.length === 1 ? "1 dia ativo" : activeDays.length + " dias ativos") : "Treinos, caminhadas e corridas"}</p>
        </div>
        <button type="button" className="ev-text-button" onClick={onDetails}>
          Ver evolução <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      {activeDays && <ActivityWeek day={day} dates={dates} activeDays={activeDays} />}
      {activeDays?.length === 0 && <p>Seu primeiro treino, caminhada ou corrida marca o dia aqui.</p>}
    </section>
  );
}
