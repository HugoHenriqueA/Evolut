import { useQuery } from "convex/react";
import { CalendarDays, Share2 } from "lucide-react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { useRef, useState } from "react";
import type { Achievement } from "../Achievements";

const dateLabel = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });
const numberLabel = new Intl.NumberFormat("pt-BR");

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function localDayKey(timestamp: number) {
  const date = new Date(timestamp);
  return dayKey(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())));
}

export default function WeeklyRecap({ day, monthlyGoal, achievements }: {
  day: string;
  monthlyGoal: number;
  achievements: Achievement[];
}) {
  const [previousWeek, setPreviousWeek] = useState(false);
  const [feedback, setFeedback] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = new Date(`${day}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7) - (previousWeek ? 7 : 0));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const startKey = dayKey(start);
  const endKey = dayKey(end);
  const inWeek = (value: string) => value >= startKey && value <= endKey && value <= day;
  const activity = useQuery(api.evolut.getWeeklyActivity, { startDay: startKey, endDay: endKey < day ? endKey : day });
  const weeklyGoal = Math.round(monthlyGoal * 12 / 52);
  const completed = activity?.workouts ?? 0;
  const trainingDays = activity?.trainingDays ?? 0;
  const minutes = activity?.activityMinutes ?? 0;
  const medals = achievements.flatMap((achievement) => achievement.levels).filter(({ unlockedAt }) =>
    unlockedAt !== null && inWeek(localDayKey(unlockedAt)),
  ).length;
  const period = `${dateLabel.format(start)} a ${dateLabel.format(end)}`;
  const stats = [
    { label: "Treinos concluídos", value: completed },
    { label: "Minutos de atividade", value: minutes },
    { label: "Dias de treino", value: trainingDays },
    { label: "Medalhas", value: medals },
  ];

  async function share() {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!activity || activity.limited || !element || !ctx) return;
    setFeedback("");
    ctx.fillStyle = "#14231c";
    ctx.fillRect(0, 0, 720, 960);
    ctx.fillStyle = "#c4f56e";
    ctx.font = "700 27px system-ui";
    ctx.fillText("EVOLUT FIT", 56, 94);
    ctx.fillStyle = "#f4f8f2";
    ctx.font = "700 74px system-ui";
    ctx.fillText("Minha semana", 52, 205);
    ctx.fillStyle = "#bfd2c2";
    ctx.font = "30px system-ui";
    ctx.fillText(period, 56, 254);
    if (weeklyGoal > 0) ctx.fillText("Meta semanal: " + weeklyGoal + (weeklyGoal === 1 ? " treino" : " treinos"), 56, 303);
    stats.forEach(({ label, value }, index) => {
      const x = 56 + (index % 2) * 312;
      const y = 335 + Math.floor(index / 2) * 226;
      ctx.fillStyle = "#233a2c";
      ctx.fillRect(x, y, 296, 196);
      ctx.fillStyle = "#c4f56e";
      ctx.font = "700 66px system-ui";
      ctx.fillText(numberLabel.format(value), x + 20, y + 91);
      ctx.fillStyle = "#f4f8f2";
      ctx.font = "24px system-ui";
      ctx.fillText(label, x + 20, y + 145);
    });
    ctx.fillStyle = "#bfd2c2";
    ctx.font = "24px system-ui";
    ctx.fillText("evolutvida.fit", 56, 900);
    const blob = await new Promise<Blob | null>((resolve) => element.toBlob(resolve, "image/png"));
    if (!blob) {
      setFeedback("Não foi possível gerar o cartão. Tente novamente.");
      return;
    }
    const file = new File([blob], `evolut-fit-${startKey}.png`, { type: "image/png" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback("Cartão salvo como imagem.");
  }

  return (
    <section className="ev-card ev-weekly-recap" aria-labelledby="weekly-recap-title">
      <div className="ev-row-title">
        <div>
          <span className="ev-card-title"><CalendarDays size={17} /> {period}</span>
          <h2 id="weekly-recap-title">Minha semana</h2>
        </div>
        <button type="button" className="ev-button ev-button-secondary" onClick={() => {
          setPreviousWeek(!previousWeek);
          setFeedback("");
        }}>{previousWeek ? "Esta semana" : "Semana anterior"}</button>
      </div>
      <dl className="ev-weekly-primary" aria-busy={!activity}>
        {stats.slice(0, 2).map(({ label, value }) => (
          <div key={label}><dt>{label}</dt><dd>{activity ? numberLabel.format(value) + (activity.limited ? "+" : "") : "—"}</dd></div>
        ))}
      </dl>
      <p>Inclui treinos, caminhadas e corridas registradas.</p>
      {weeklyGoal > 0 ? (
        <div className="ev-weekly-goal">
          <div>
            <strong id="weekly-workout-goal">Meta semanal</strong>
            <span>{activity ? numberLabel.format(completed) : "—"} de {numberLabel.format(weeklyGoal)} {weeklyGoal === 1 ? "treino" : "treinos"}</span>
          </div>
          {activity && (
            <progress aria-labelledby="weekly-workout-goal" value={Math.min(completed, weeklyGoal)} max={weeklyGoal} />
          )}
          <p>Referência estimada a partir da sua meta mensal.</p>
        </div>
      ) : (
        <p className="ev-weekly-goal">{monthlyGoal > 0
          ? "Meta mensal: " + numberLabel.format(monthlyGoal) + (monthlyGoal === 1 ? " treino." : " treinos.")
          : "Defina uma meta de treinos em Mais → Metas."}</p>
      )}
      <div className="ev-weekly-recap-footer">
        <button type="button" className="ev-button" disabled={!activity || activity.limited || !(completed || minutes || medals)} onClick={() => void share()}>
          <Share2 size={16} /> Compartilhar cartão
        </button>
        <p>O cartão inclui os totais da semana, os dias de treino e as medalhas.</p>
      </div>
      {feedback && <p role="status">{feedback}</p>}
      <canvas ref={canvas} width={720} height={960} hidden />
    </section>
  );
}
