// Open Exercise Illustrations, CC0-1.0. See public/exercise-guides/credits.txt.
import type { MuscleRegion } from "./exercise-muscles";

export type ExerciseIllustration = {
  folder: string;
  frames: readonly string[];
  primary: readonly MuscleRegion[];
  secondary: readonly MuscleRegion[];
};

export const exerciseIllustrations: Readonly<Partial<Record<string, ExerciseIllustration>>> = {
  "supino-maquina": { folder: "chest-press-machine", frames: ["start.webp", "end.webp"], primary: ["peito"], secondary: ["triceps", "ombroFrente"] },
  "marcha-no-lugar": { folder: "marching-in-place", frames: ["start.webp", "end.webp"], primary: ["quadriceps"], secondary: ["panturrilhas", "gluteos"] },
  "caminhada": { folder: "caminhada-leve", frames: ["start.webp", "end.webp"], primary: ["panturrilhas", "quadriceps"], secondary: ["posteriores", "gluteos"] },
  "sentar-levantar": { folder: "sentar-levantar", frames: ["start.webp", "end.webp"], primary: ["quadriceps", "gluteos"], secondary: ["abdomen"] },
  "agachamento-parede": { folder: "wall-sit", frames: ["hold.webp"], primary: ["quadriceps"], secondary: ["gluteos"] },
  "triceps-corda": { folder: "triceps-corda", frames: ["start.webp", "end.webp"], primary: ["triceps"], secondary: [] },
  "supino-reto": {"folder":"bench-press","frames":["start.webp","end.webp"],"primary":["peito","triceps"],"secondary":["ombros"]},
  "supino-inclinado": {"folder":"incline-bench-press","frames":["start.webp","end.webp"],"primary":["peito","triceps"],"secondary":["ombros"]},
  "crucifixo-maquina": {"folder":"pec-deck","frames":["start.webp","end.webp"],"primary":["peito"],"secondary":["ombros"]},
  "flexao-peito": {"folder":"push-up","frames":["start.webp","end.webp"],"primary":["peito","triceps"],"secondary":["ombros"]},
  "flexao-parede": {"folder":"wall-push-up","frames":["start.webp","end.webp"],"primary":["peito","triceps"],"secondary":["ombros"]},
  "flexao-inclinada": {"folder":"incline-push-up","frames":["start.webp","end.webp"],"primary":["peito","triceps"],"secondary":["ombros"]},
  "flexao-joelhos": {"folder":"knee-push-up","frames":["start.webp","end.webp"],"primary":["peito","triceps"],"secondary":["ombros"]},
  "triceps-pulley": {"folder":"tricep-pushdowns","frames":["start.webp","end.webp"],"primary":["triceps"],"secondary":[]},
  "triceps-frances": {"folder":"overhead-triceps-extension","frames":["start.webp","end.webp"],"primary":["triceps"],"secondary":[]},
  "triceps-testa": {"folder":"dumbbell-skull-crusher","frames":["start.webp","end.webp"],"primary":["triceps"],"secondary":[]},
  "puxada-frontal": {"folder":"lat-pulldown","frames":["start.webp","end.webp"],"primary":["dorsal","costas"],"secondary":["biceps","abdomen"]},
  "remada-baixa": {"folder":"seated-cable-row","frames":["start.webp","end.webp"],"primary":["costas","dorsal"],"secondary":["biceps","trapezio"]},
  "remada-halter": {"folder":"dumbbell-row","frames":["start.webp","end.webp"],"primary":["costas","dorsal"],"secondary":["biceps","trapezio"]},
  "pulldown": {"folder":"straight-arm-pulldown","frames":["start.webp","end.webp"],"primary":["dorsal","costas"],"secondary":["biceps","abdomen"]},
  "rosca-direta": {"folder":"barbell-curl","frames":["start.webp","end.webp"],"primary":["biceps"],"secondary":["antebracos"]},
  "rosca-martelo": {"folder":"hammer-curls","frames":["start.webp","end.webp"],"primary":["biceps"],"secondary":["antebracos"]},
  "rosca-alternada": {"folder":"alternating-dumbbell-curl","frames":["start.webp","end.webp"],"primary":["biceps"],"secondary":["antebracos"]},
  "rosca-concentrada": {"folder":"concentration-curl","frames":["start.webp","end.webp"],"primary":["biceps"],"secondary":["antebracos"]},
  "elevacao-lateral": {"folder":"lateral-raises","frames":["start.webp","end.webp"],"primary":["ombros"],"secondary":[]},
  "desenvolvimento": {"folder":"dumbbell-shoulder-press","frames":["start.webp","end.webp"],"primary":["ombros","triceps"],"secondary":["abdomen","peito"]},
  "elevacao-frontal": {"folder":"front-raises","frames":["start.webp","end.webp"],"primary":["ombros"],"secondary":[]},
  "voador-inverso": {"folder":"reverse-pec-deck","frames":["start.webp","end.webp"],"primary":["ombros","trapezio"],"secondary":["costas"]},
  "ombro-parede": {"folder":"wall-slides","frames":["start.webp","end.webp"],"primary":["ombros"],"secondary":[]},
  "agachamento": {"folder":"squat","frames":["start.webp","end.webp"],"primary":["quadriceps","gluteos"],"secondary":["posteriores","abdomen"]},
  "agachamento-livre": {"folder":"bodyweight-squat","frames":["start.webp","end.webp"],"primary":["quadriceps","gluteos"],"secondary":["posteriores","abdomen"]},
  "afundo": {"folder":"dumbbell-lunge","frames":["start.webp","end.webp"],"primary":["quadriceps","gluteos"],"secondary":["posteriores","abdomen"]},
  "leg-press": {"folder":"leg-press","frames":["start.webp","end.webp"],"primary":["quadriceps","gluteos"],"secondary":["posteriores","abdomen"]},
  "cadeira-extensora": {"folder":"leg-extension","frames":["start.webp","end.webp"],"primary":["quadriceps"],"secondary":[]},
  "panturrilha": {"folder":"calf-raises","frames":["start.webp","end.webp"],"primary":["panturrilhas"],"secondary":[]},
  "panturrilha-pausada": {"folder":"calf-raises","frames":["start.webp","end.webp"],"primary":["panturrilhas"],"secondary":[]},
  "panturrilha-leg": {"folder":"leg-press-calf-raise","frames":["start.webp","end.webp"],"primary":["panturrilhas"],"secondary":[]},
  "panturrilha-unilateral": {"folder":"single-leg-calf-raise","frames":["start.webp","end.webp"],"primary":["panturrilhas"],"secondary":[]},
  "terra-romeno": {"folder":"dumbbell-romanian-deadlift","frames":["start.webp","end.webp"],"primary":["gluteos","posteriores"],"secondary":["lombar","abdomen"]},
  "mesa-flexora": {"folder":"leg-curl","frames":["start.webp","end.webp"],"primary":["posteriores"],"secondary":["panturrilhas"]},
  "flexora-sentada": {"folder":"seated-leg-curl","frames":["start.webp","end.webp"],"primary":["posteriores"],"secondary":["panturrilhas"]},
  "flexao-joelho-bola": {"folder":"stability-ball-hamstring-curl","frames":["start.webp","end.webp"],"primary":["posteriores"],"secondary":["gluteos","abdomen"]},
  "elevacao-pelvica": {"folder":"glute-bridge","frames":["start.webp","end.webp"],"primary":["gluteos"],"secondary":["posteriores","abdomen"]},
  "abducao": {"folder":"side-lying-leg-raise","frames":["start.webp","end.webp"],"primary":["gluteos"],"secondary":["abdomen"]},
  "abducao-em-pe": {"folder":"standing-hip-abduction","frames":["start.webp","end.webp"],"primary":["gluteos"],"secondary":["abdomen"]},
  "coice": {"folder":"donkey-kicks","frames":["start.webp","end.webp"],"primary":["gluteos"],"secondary":["posteriores","abdomen"]},
  "ponte-unilateral": {"folder":"single-leg-glute-bridge","frames":["start.webp","end.webp"],"primary":["gluteos"],"secondary":["posteriores","abdomen"]},
  "elevacao-w": {"folder":"prone-w-raise","frames":["start.webp","end.webp"],"primary":["ombros","trapezio"],"secondary":["costas"]},
  "anjo-reverso": {"folder":"reverse-snow-angels","frames":["start.webp","end.webp"],"primary":["ombros","trapezio"],"secondary":["costas"]},
  "flexao-joelho-livre": {"folder":"standing-hamstring-curl","frames":["start.webp","end.webp"],"primary":["posteriores"],"secondary":[]},
  "dobradica-livre": {"folder":"bodyweight-good-mornings","frames":["start.webp","end.webp"],"primary":["posteriores","gluteos"],"secondary":["lombar"]},
  "bicicleta": {"folder":"stationary-bike","frames":["hold.webp"],"primary":["quadriceps"],"secondary":["gluteos","posteriores","panturrilhas"]},
};
