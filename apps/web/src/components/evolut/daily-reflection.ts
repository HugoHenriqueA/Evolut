const reflections = [
  "O que fez bem a você hoje, mesmo por um instante?",
  "Talvez já tenha acontecido algo bom que mereça mais um minuto da sua atenção.",
  "Um gesto gentil que você recebeu também faz parte da sua história de hoje.",
  "Pense em alguém cuja presença deixa sua vida mais leve.",
  "Há valor nas coisas simples que você conseguiu fazer hoje.",
  "Se o dia estiver corrido, guarde um instante para perceber como você está.",
  "Qual detalhe do seu dia você gostaria de lembrar amanhã?",
  "Você pode agradecer por um momento bom em um dia difícil.",
  "Lembre-se de uma conversa que trouxe calma, riso ou companhia.",
  "Uma pausa pode ser a parte do dia de que você mais precisava.",
  "Que pequena gentileza você pode fazer por si hoje?",
  "Repare em algo que você tem agora e já desejou ter.",
  "Uma refeição tranquila também pode ser um momento para agradecer.",
  "O que hoje trouxe um pouco de leveza para a sua vida?",
] as const;

export function dailyReflection(day: string) {
  const index = Math.floor(Date.parse(day + "T00:00:00Z") / 86_400_000);
  return reflections[((index % reflections.length) + reflections.length) % reflections.length] ?? reflections[0];
}
