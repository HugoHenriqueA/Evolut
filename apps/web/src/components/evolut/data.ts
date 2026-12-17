export type Exercise = {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  defaultSets: number;
  minRepetitions: number;
  maxRepetitions: number;
  restSeconds: number;
  instructions: string;
  tip: string;
};

export const exercises: Exercise[] = [
  { id: "supino-reto", name: "Supino reto", muscleGroup: "Peito", equipment: "Barra", defaultSets: 4, minRepetitions: 8, maxRepetitions: 12, restSeconds: 120, instructions: "Deite no banco, mantenha os pés firmes no chão e empurre a barra para cima de forma controlada.", tip: "Mantenha as escápulas estabilizadas e evite perder o controle da barra." },
  { id: "supino-inclinado", name: "Supino inclinado", muscleGroup: "Peito", equipment: "Barra", defaultSets: 4, minRepetitions: 8, maxRepetitions: 12, restSeconds: 120, instructions: "Deite no banco inclinado e empurre a barra verticalmente, mantendo o movimento controlado.", tip: "Evite deixar os cotovelos excessivamente abertos durante o movimento." },
  { id: "crucifixo-maquina", name: "Crucifixo na máquina", muscleGroup: "Peito", equipment: "Máquina", defaultSets: 3, minRepetitions: 10, maxRepetitions: 15, restSeconds: 90, instructions: "Sente-se na máquina, mantenha o peito aberto e aproxime os braços de forma controlada.", tip: "Evite usar impulso para completar o movimento." },
  { id: "puxada-frontal", name: "Puxada frontal", muscleGroup: "Costas", equipment: "Polia", defaultSets: 4, minRepetitions: 8, maxRepetitions: 12, restSeconds: 120, instructions: "Puxe a barra em direção à parte superior do peito mantendo o tronco estável.", tip: "Concentre o movimento nas costas e evite puxar apenas com os braços." },
  { id: "remada-baixa", name: "Remada baixa", muscleGroup: "Costas", equipment: "Polia", defaultSets: 4, minRepetitions: 8, maxRepetitions: 12, restSeconds: 120, instructions: "Puxe o cabo em direção ao abdômen mantendo a coluna estável.", tip: "Evite movimentar excessivamente o tronco para gerar impulso." },
  { id: "remada-alta", name: "Remada alta com barra", muscleGroup: "Ombros", equipment: "Barra", defaultSets: 4, minRepetitions: 10, maxRepetitions: 12, restSeconds: 90, instructions: "Segure a barra e eleve-a de forma controlada em direção à parte superior do tronco.", tip: "Utilize uma amplitude confortável e mantenha o movimento controlado." },
  { id: "elevacao-lateral", name: "Elevação lateral", muscleGroup: "Ombros", equipment: "Halteres", defaultSets: 3, minRepetitions: 10, maxRepetitions: 15, restSeconds: 90, instructions: "Eleve os braços lateralmente até uma posição confortável e retorne lentamente.", tip: "Evite balançar o corpo para conseguir completar as repetições." },
  { id: "rosca-direta", name: "Rosca direta", muscleGroup: "Bíceps", equipment: "Barra", defaultSets: 3, minRepetitions: 8, maxRepetitions: 12, restSeconds: 90, instructions: "Flexione os cotovelos levando a barra em direção ao peito e retorne lentamente.", tip: "Mantenha os cotovelos próximos ao corpo." },
  { id: "rosca-martelo", name: "Rosca martelo", muscleGroup: "Bíceps", equipment: "Halteres", defaultSets: 3, minRepetitions: 8, maxRepetitions: 12, restSeconds: 90, instructions: "Segure os halteres com as palmas voltadas uma para a outra e flexione os cotovelos.", tip: "Evite movimentar os ombros para ajudar na execução." },
  { id: "triceps-pulley", name: "Tríceps pulley", muscleGroup: "Tríceps", equipment: "Polia", defaultSets: 3, minRepetitions: 10, maxRepetitions: 15, restSeconds: 90, instructions: "Empurre a barra para baixo estendendo os cotovelos e retorne de forma controlada.", tip: "Mantenha os cotovelos próximos ao corpo." },
  { id: "agachamento", name: "Agachamento livre", muscleGroup: "Pernas", equipment: "Barra", defaultSets: 4, minRepetitions: 6, maxRepetitions: 10, restSeconds: 150, instructions: "Posicione a barra, desça de forma controlada e retorne mantendo estabilidade.", tip: "Priorize controle e técnica durante todo o movimento." },
  { id: "leg-press", name: "Leg press", muscleGroup: "Pernas", equipment: "Máquina", defaultSets: 4, minRepetitions: 8, maxRepetitions: 12, restSeconds: 120, instructions: "Empurre a plataforma mantendo os pés firmes e retorne de maneira controlada.", tip: "Evite perder o controle durante a descida." },
  { id: "cadeira-extensora", name: "Cadeira extensora", muscleGroup: "Pernas", equipment: "Máquina", defaultSets: 3, minRepetitions: 10, maxRepetitions: 15, restSeconds: 90, instructions: "Estenda os joelhos levantando o apoio e retorne lentamente.", tip: "Faça o movimento de maneira controlada." },
];
