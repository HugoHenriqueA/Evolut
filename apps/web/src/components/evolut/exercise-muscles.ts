import { exerciseIllustrations } from "./exercise-illustrations";

export const muscleRegions = {
  peito: { label: "Peitoral maior", shapes: ["CHEST"] },
  peitoSuperior: { label: "Parte superior do peitoral", shapes: ["CHEST"], clip: "upper-chest" },
  dorsal: { label: "Dorsal · laterais das costas", shapes: ["UPPER_BACK"] },
  costas: { label: "Parte média e alta das costas", shapes: ["UPPER_BACK", "TRAPEZIUS"] },
  lombar: { label: "Lombar", shapes: ["LOWER_BACK"] },
  trapezio: { label: "Trapézio", shapes: ["TRAPEZIUS"] },
  biceps: { label: "Bíceps · frente do braço", shapes: ["BICEPS"] },
  triceps: { label: "Tríceps · atrás do braço", shapes: ["TRICEPS"] },
  antebracos: { label: "Antebraços", shapes: ["FOREARM"] },
  ombros: { label: "Deltoides · ombros", shapes: ["FRONT_DELTOIDS", "BACK_DELTOIDS"] },
  ombroFrente: { label: "Parte da frente dos ombros", shapes: ["FRONT_DELTOIDS"] },
  ombroLateral: { label: "Parte lateral dos ombros", shapes: ["FRONT_DELTOIDS", "BACK_DELTOIDS"] },
  ombroTras: { label: "Parte de trás dos ombros", shapes: ["BACK_DELTOIDS"] },
  abdomen: { label: "Abdômen e estabilização do tronco", shapes: ["ABS", "OBLIQUES"] },
  obliquos: { label: "Laterais do abdômen", shapes: ["OBLIQUES"] },
  quadriceps: { label: "Quadríceps · frente da coxa", shapes: ["QUADRICEPS"] },
  posteriores: { label: "Posteriores da coxa", shapes: ["HAMSTRING"] },
  panturrilhas: { label: "Panturrilhas", shapes: ["CALVES", "LEFT_SOLEUS", "RIGHT_SOLEUS"] },
  gluteos: { label: "Glúteos", shapes: ["GLUTEAL"] },
  gluteoLateral: { label: "Glúteos laterais · lado do quadril", shapes: ["GLUTEAL"], clip: "outer-hip" },
  pescoco: { label: "Pescoço", shapes: ["NECK"] },
} satisfies Record<string, { label: string; shapes: readonly string[]; clip?: "upper-chest" | "outer-hip" }>;

export type MuscleRegion = keyof typeof muscleRegions;
type MuscleFocus = { primary: readonly MuscleRegion[]; secondary: readonly MuscleRegion[] };

const pushUp: MuscleFocus = { primary: ["peito"], secondary: ["triceps", "ombroFrente", "abdomen"] };
const backPull: MuscleFocus = { primary: ["dorsal"], secondary: ["biceps", "antebracos"] };
const cableRow: MuscleFocus = { primary: ["dorsal", "costas"], secondary: ["biceps", "ombroTras"] };
const chestPress: MuscleFocus = { primary: ["peito"], secondary: ["triceps", "ombroFrente"] };
const tricepsFocus: MuscleFocus = { primary: ["triceps"], secondary: [] };
const bicepsFocus: MuscleFocus = { primary: ["biceps"], secondary: ["antebracos"] };
const squat: MuscleFocus = { primary: ["quadriceps", "gluteos"], secondary: ["abdomen"] };
const curlLeg: MuscleFocus = { primary: ["posteriores"], secondary: [] };

const specific: Readonly<Partial<Record<string, MuscleFocus>>> = {
  "supino-reto": chestPress,
  "supino-maquina": chestPress,
  "supino-inclinado": { ...chestPress, primary: ["peitoSuperior"] },
  "crucifixo-maquina": { primary: ["peito"], secondary: ["ombroFrente"] },
  "flexao-peito": pushUp,
  "flexao-parede": pushUp,
  "flexao-inclinada": pushUp,
  "flexao-joelhos": pushUp,
  "triceps-pulley": tricepsFocus,
  "triceps-corda": tricepsFocus,
  "triceps-frances": tricepsFocus,
  "triceps-testa": tricepsFocus,
  "triceps-extensao-manual": tricepsFocus,
  "triceps-parede": { primary: ["triceps"], secondary: ["peito", "ombroFrente"] },
  "triceps-inclinada": { primary: ["triceps"], secondary: ["peito", "ombroFrente"] },
  "triceps-joelhos": { primary: ["triceps"], secondary: ["peito", "ombroFrente"] },
  "puxada-frontal": backPull,
  "pulldown": { primary: ["dorsal"], secondary: ["abdomen"] },
  "remada-baixa": cableRow,
  "remada-halter": cableRow,
  "remada-toalha": cableRow,
  "remada-manual": cableRow,
  "remada-auto": cableRow,
  "remada-isometrica": cableRow,
  "remada-alta": { primary: ["ombroLateral", "trapezio"], secondary: ["biceps"] },
  "elevacao-w": { primary: ["ombroTras", "trapezio"], secondary: ["costas"] },
  "anjo-reverso": { primary: ["ombroTras", "costas"], secondary: ["trapezio"] },
  "rosca-direta": bicepsFocus,
  "rosca-alternada": bicepsFocus,
  "rosca-concentrada": bicepsFocus,
  "rosca-martelo": bicepsFocus,
  "elevacao-frontal": { primary: ["ombroFrente"], secondary: [] },
  "ombro-frontal-livre": { primary: ["ombroFrente"], secondary: [] },
  "elevacao-lateral": { primary: ["ombroLateral"], secondary: ["trapezio"] },
  "ombro-lateral-livre": { primary: ["ombroLateral"], secondary: [] },
  "desenvolvimento": { primary: ["ombroFrente", "ombroLateral"], secondary: ["triceps"] },
  "voador-inverso": { primary: ["ombroTras"], secondary: ["trapezio", "costas"] },
  "ombro-isometrico": { primary: ["ombroTras"], secondary: [] },
  agachamento: squat,
  "agachamento-livre": squat,
  "agachamento-parede": { primary: ["quadriceps"], secondary: ["gluteos"] },
  "sentar-levantar": squat,
  "afundo-apoiado": squat,
  "terra-romeno": { primary: ["posteriores", "gluteos"], secondary: ["lombar", "antebracos"] },
  "mesa-flexora": curlLeg,
  "flexora-sentada": curlLeg,
  "flexao-joelho-livre": curlLeg,
  "flexao-joelho-deitado": curlLeg,
  "flexao-joelho-bola": { primary: ["posteriores"], secondary: ["gluteos", "abdomen"] },
  "ponte-calcanhares": { primary: ["posteriores", "gluteos"], secondary: [] },
  abducao: { primary: ["gluteoLateral"], secondary: [] },
  "abducao-em-pe": { primary: ["gluteoLateral"], secondary: [] },
  caminhada: { primary: ["panturrilhas", "quadriceps"], secondary: ["posteriores", "gluteos"] },
  "marcha-no-lugar": { primary: ["quadriceps"], secondary: ["panturrilhas", "gluteos"] },
  bicicleta: { primary: ["quadriceps"], secondary: ["gluteos", "posteriores", "panturrilhas"] },
};

const byGroup: Readonly<Partial<Record<string, MuscleRegion>>> = {
  Peito: "peito",
  Tríceps: "triceps",
  Costas: "costas",
  Bíceps: "biceps",
  Ombros: "ombros",
  Pernas: "quadriceps",
  Quadríceps: "quadriceps",
  Panturrilhas: "panturrilhas",
  Posteriores: "posteriores",
  Glúteos: "gluteos",
  Abdômen: "abdomen",
};

export function getMuscleFocus(id: string, group: string): MuscleFocus | null {
  const entry = specific[id] ?? exerciseIllustrations[id];
  if (entry?.primary.length) return {
    primary: entry.primary,
    secondary: entry.secondary.filter((region) => !entry.primary.includes(region)),
  };
  const primary = byGroup[group];
  return primary ? { primary: [primary], secondary: [] } : null;
}
