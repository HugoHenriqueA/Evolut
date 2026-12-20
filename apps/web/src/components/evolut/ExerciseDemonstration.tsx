import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Exercise } from "./data";
import { anterior, posterior } from "./exercise-anatomy-polygons";
import { exerciseIllustrations } from "./exercise-illustrations";
import { getMuscleFocus, muscleRegions, type MuscleRegion } from "./exercise-muscles";
import { exerciseInstructions } from "./exercise-instructions";

const poseLabels: Record<string, string> = {
  "start.webp": "Posição inicial",
  "mid.webp": "Durante o movimento",
  "end.webp": "Posição final",
};

type MuscleFocus = NonNullable<ReturnType<typeof getMuscleFocus>>;

export function ExerciseTechnique({ exercise }: { exercise: Exercise }) {
  const steps = exerciseInstructions[exercise.id];
  return (
    <>
      <ExerciseDemonstration exercise={exercise} />
      {steps ? <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol> : <p>{exercise.instructions}</p>}
      <p>{exercise.tip}</p>
    </>
  );
}
const neutral = "#56665f";
const auxiliary = "#66c3b9";
const featured = "#cff477";

function drawAnatomy(
  context: CanvasRenderingContext2D,
  shapes: typeof anterior,
  focus: MuscleFocus,
) {
  context.setTransform(0.24, 0, 0, 0.24, 0, 0);
  context.clearRect(0, 0, 1000, 2200);
  context.lineJoin = "round";
  const regionPaths = new Map<string, Path2D>();
  for (const [key, polygons] of shapes) {
    const path = new Path2D();
    for (const polygon of polygons) {
      const points = polygon.split(/\s+/).map(Number);
      path.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
      path.closePath();
    }
    regionPaths.set(key, path);
    context.fillStyle = neutral;
    context.fill(path);
    context.strokeStyle = "#202a26";
    context.lineWidth = 9;
    context.stroke(path);
  }

  function highlight(regions: readonly MuscleRegion[], color: string) {
    for (const key of regions) {
      const region = muscleRegions[key];
      context.save();
      if (key === "panturrilhas" && shapes === anterior) {
        context.restore();
        continue;
      }
      if ("clip" in region && region.clip === "upper-chest") {
        context.beginPath();
        context.rect(0, 0, 1000, 493);
        context.clip();
      } else if ("clip" in region && region.clip === "outer-hip") {
        context.beginPath();
        context.rect(260, 955, 144, 210);
        context.rect(596, 955, 144, 210);
        context.clip();
      }
      context.fillStyle = color;
      for (const name of region.shapes) {
        const path = regionPaths.get(name);
        if (path) context.fill(path);
      }
      context.restore();
    }
  }

  highlight(focus.secondary, auxiliary);
  highlight(focus.primary, featured);
}

function BodyMap({ orientation, focus }: {
  orientation: "front" | "back";
  focus: MuscleFocus;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const front = orientation === "front";

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (context) drawAnatomy(context, front ? anterior : posterior, focus);
  }, [focus, front]);

  return (
    <div>
      <canvas ref={canvas} width={240} height={528} aria-hidden="true" />
      <span>{front ? "Frente" : "Costas"}</span>
    </div>
  );
}

export default function ExerciseDemonstration({ exercise }: {
  exercise: Pick<Exercise, "id" | "name" | "muscleGroup">;
}) {
  const illustration = exerciseIllustrations[exercise.id];
  const focus = useMemo(() => getMuscleFocus(exercise.id, exercise.muscleGroup), [exercise.id, exercise.muscleGroup]);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [badFrames, setBadFrames] = useState<string[]>([]);
  const currentFrame = illustration?.frames[frame];
  const stepsAlternate = exercise.id === "caminhada" || exercise.id === "marcha-no-lugar";
  const poseLabel = (image: string, position: number) => stepsAlternate
    ? `Passo ${position + 1}`
    : poseLabels[image] ?? `Posição ${position + 1}`;
  const pose = illustration?.frames.length === 1 ? "Posição de referência"
    : currentFrame ? poseLabel(currentFrame, frame) : "";
  const frameCount = illustration?.frames.length ?? 0;

  useEffect(() => {
    if (!playing || frameCount < 2) return;
    const timer = window.setInterval(() => setFrame((position) => (position + 1) % frameCount), 1800);
    return () => window.clearInterval(timer);
  }, [frameCount, playing]);

  if (!illustration && !focus) return null;

  return (
    <section className={illustration ? "ev-exercise-guide has-poses" : "ev-exercise-guide"} aria-label={`Guia de ${exercise.name}`}>
      {illustration && currentFrame && (
        <figure className="ev-exercise-pose">
          <div className="ev-exercise-pose-view">
            {badFrames.includes(currentFrame) ? (
              <p role="status">Imagem indisponível. Confira os músculos e as instruções.</p>
            ) : (
              <Image
                src={`/exercise-guides/${illustration.folder}/${currentFrame}`}
                alt={`${exercise.name} · ${pose.toLocaleLowerCase("pt-BR")}`}
                fill
                unoptimized
                sizes="(max-width: 620px) 90vw, 430px"
                onError={() => setBadFrames((frames) => [...frames, currentFrame])}
              />
            )}
          </div>
          <figcaption>
            {illustration.frames.length > 1 ? (
              <div className="ev-exercise-pose-tabs" aria-label="Etapas da demonstração">
                {illustration.frames.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    aria-pressed={frame === index}
                    onClick={() => {
                      setPlaying(false);
                      setFrame(index);
                    }}
                  >
                    {poseLabel(image, index)}
                  </button>
                ))}
              </div>
            ) : <span>{pose}</span>}
            {frameCount > 1 && (
              <button
                className="ev-button ev-button-secondary"
                type="button"
                aria-pressed={playing}
                onClick={() => setPlaying(!playing)}
              >
                {playing ? "Pausar sequência" : "Reproduzir sequência"}
              </button>
            )}
            {(exercise.id === "panturrilha" || exercise.id === "panturrilha-unilateral" ||
              exercise.id === "panturrilha-pausada") && <p>Ilustração com degrau.</p>}
            {exercise.id === "panturrilha-pausada" && <p>Faça a pausa no ponto mais alto, como indica a instrução.</p>}
          </figcaption>
        </figure>
      )}
      {focus && (
        <section className="ev-exercise-muscles" aria-label="Músculos trabalhados">
          <h4>Músculos trabalhados</h4>
          <div className="ev-exercise-body-maps" aria-hidden="true">
            <BodyMap orientation="front" focus={focus} />
            <BodyMap orientation="back" focus={focus} />
          </div>
          <dl>
            <div>
              <dt className="ev-exercise-primary">Foco principal</dt>
              <dd>{focus.primary.map((region) => muscleRegions[region].label).join(", ")}</dd>
            </div>
            {focus.secondary.length > 0 && (
              <div>
                <dt className="ev-exercise-secondary">Auxiliares</dt>
                <dd>{focus.secondary.map((region) => muscleRegions[region].label).join(", ")}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </section>
  );
}
