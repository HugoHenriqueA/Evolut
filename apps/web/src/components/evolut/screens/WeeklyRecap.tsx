import { CalendarDays, Share2 } from "lucide-react";
import { useRef, useState } from "react";
import type { Achievement } from "../Achievements";

export type WeeklyWorkout = { day: string; completed: boolean; durationSeconds?: number };
const dateLabel = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });
const numberLabel = new Intl.NumberFormat("pt-BR");

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function localDayKey(timestamp: number) {
  const date = new Date(timestamp);
  return dayKey(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())));
}

export default function WeeklyRecap({ day, workouts, achievements }: {
  day: string;
  workouts: WeeklyWorkout[];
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
  const completed = workouts.filter((workout) => workout.completed && inWeek(workout.day));
  const trainingDays = new Set(completed.map((workout) => workout.day));
  const minutes = Math.round(completed.reduce((sum, workout) => sum + (workout.durationSeconds ?? 0), 0) / 60);
  const medals = achievements.flatMap((achievement) => achievement.levels).filter(({ unlockedAt }) =>
    unlockedAt !== null && inWeek(localDayKey(unlockedAt)),
  ).length;
  const period = `${dateLabel.format(start)} a ${dateLabel.format(end)}`;
  const stats = [
    { label: "Treinos concluídos", value: completed.length },
    { label: "Dias de treino", value: trainingDays.size },
    { label: "Minutos de treino", value: minutes },
    { label: "Medalhas", value: medals },
  ];

  async function share() {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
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
      <dl>
        {stats.map(({ label, value }) => (
          <div key={label}><dt>{label}</dt><dd>{numberLabel.format(value)}</dd></div>
        ))}
      </dl>
      <div className="ev-weekly-recap-footer">
        <button type="button" className="ev-button" disabled={!completed.length && !medals} onClick={() => void share()}>
          <Share2 size={16} /> Compartilhar cartão
        </button>
        <p>O cartão mostra apenas os números acima.</p>
      </div>
      {feedback && <p role="status">{feedback}</p>}
      <canvas ref={canvas} width={720} height={960} hidden />
    </section>
  );
}
