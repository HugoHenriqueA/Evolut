import { ArrowRight, Check, Share2 } from "lucide-react";
import { CloseButton } from "@/components/window-navigation";
import { useEffect, useRef, useState } from "react";
import { formatDuration } from "./movement-math";
import { shareCard } from "./share-card";

export type WorkoutCompletion = { durationSeconds: number; exercises: number; sets: number };

export default function WorkoutComplete({ result, onClose }: {
  result: WorkoutCompletion;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [feedback, setFeedback] = useState("");
  const [sharing, setSharing] = useState(false);
  const duration = formatDuration(result.durationSeconds);
  const exerciseLabel = result.exercises === 1 ? "exercício" : "exercícios";
  const setLabel = result.sets === 1 ? "série concluída" : "séries concluídas";

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const background = ctx.createLinearGradient(0, 0, 720, 1280);
    background.addColorStop(0, "#1d321c");
    background.addColorStop(0.72, "#0a0d0b");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 720, 1280);
    ctx.strokeStyle = "#34492e";
    ctx.lineWidth = 2;
    for (let ring = 0; ring < 4; ring++) {
      ctx.beginPath();
      ctx.ellipse(550, 380, 212 + ring * 40, 255 + ring * 40, -0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(93, 150);
    ctx.rotate(-Math.PI / 15);
    ctx.fillStyle = "#b8f23d";
    ctx.beginPath();
    ctx.roundRect(-29, -29, 58, 58, 15);
    ctx.fill();
    ctx.rotate(Math.PI / 7.5);
    ctx.fillStyle = "#101810";
    ctx.beginPath();
    ctx.roundRect(-5, -19, 10, 38, 5);
    ctx.fill();
    ctx.restore();
    ctx.font = "700 27px system-ui";
    ctx.fillStyle = "#f4f6f2";
    ctx.fillText("EVOLUT FIT", 146, 159);
    ctx.font = "800 94px system-ui";
    ctx.fillText("Treino", 64, 363);
    ctx.fillStyle = "#b8f23d";
    ctx.fillText("concluído.", 64, 461, 580);
    const metrics = [
      { label: "Tempo de treino", value: duration },
      { label: "Exercícios", value: String(result.exercises) },
      { label: "Séries concluídas", value: String(result.sets) },
    ];
    metrics.forEach(({ label, value }, index) => {
      const y = 572 + index * 151;
      ctx.fillStyle = "#162319";
      ctx.beginPath();
      ctx.roundRect(64, y, 592, 126, 23);
      ctx.fill();
      ctx.fillStyle = "#c7d9c6";
      ctx.font = "500 25px system-ui";
      ctx.fillText(label, 90, y + 41);
      ctx.fillStyle = "#f4f6f2";
      ctx.font = "750 47px system-ui";
      ctx.fillText(value, 90, y + 97);
    });
    ctx.fillStyle = "#b8f23d";
    ctx.font = "650 31px system-ui";
    ctx.fillText("evolutvida.fit", 64, 1143);
  }, [duration, result.exercises, result.sets]);

  async function share() {
    if (!canvas.current || sharing) return;
    setSharing(true);
    setFeedback("");
    try {
      setFeedback(await shareCard(canvas.current, "evolut-fit-treino.png", "Treino concluído no Evolut Fit"));
    } catch {
      setFeedback("Não foi possível compartilhar a imagem. Tente novamente.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <dialog ref={dialog} className="ev-workout-complete" aria-labelledby="workout-complete-title" onCancel={(event) => {
      event.preventDefault();
      onClose();
    }}>
      <header>
        <span className="ev-complete-check"><Check size={21} aria-hidden="true" /></span>
        <div><h2 id="workout-complete-title">Treino salvo!</h2><p>Seu treino já está no histórico.</p></div>
        <CloseButton label="Fechar resumo do treino" onClick={onClose} />
      </header>
      <canvas ref={canvas} width={720} height={1280} role="img"
        aria-label={duration + " de treino, " + result.exercises + " " + exerciseLabel + " e " + result.sets + " " + setLabel} />
      <footer>
        <button type="button" className="ev-button" onClick={() => void share()} disabled={sharing}>
          <Share2 size={16} aria-hidden="true" /> {sharing ? "Preparando imagem…" : "Compartilhar cartão"}
        </button>
        <button type="button" className="ev-button ev-button-secondary" onClick={onClose}>
          Continuar <ArrowRight size={16} aria-hidden="true" />
        </button>
      </footer>
      {feedback && <p role="status">{feedback}</p>}
    </dialog>
  );
}
