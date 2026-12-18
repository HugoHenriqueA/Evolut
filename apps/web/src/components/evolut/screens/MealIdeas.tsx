import { readIntakeChoices, type NutritionIntakeResponses } from "./NutritionIntakeQuestionnaire";

export default function MealIdeas({ intake }: { intake: NutritionIntakeResponses }) {
  const setup = intake.setup;
  if (setup?.status !== "complete") return null;
  const { budget, meals } = readIntakeChoices(intake);

  const foodNotes = [
    ...intake.restrictions,
    ...intake.allergies,
    ...intake.healthConditions.filter((item) => item !== "Prefiro não informar"),
    ...intake.preferences.filter((item) => item !== "Sem preferência"),
  ].filter((item) => item !== "Nenhuma" && item !== "Prefiro não informar");
  const routine: Record<string, string> = {
    home: "Planeje duas refeições que possam usar os mesmos ingredientes e guarde porções para outros dias.",
    quick:
      "Escolha uma preparação que você já conhece e anote os ingredientes que costuma ter em casa.",
    outside: "Salve os lugares onde costuma comer e confira os ingredientes antes de escolher.",
    batch: "Monte a lista a partir das marmitas que pretende preparar na semana.",
    family: "Combine com quem come junto quais refeições ou ingredientes podem ser compartilhados.",
  };
  const budgetIdeas: Record<string, string> = {
    economic: "Compare o preço por quilo ou litro e escolha conforme o preço da sua região.",
    pantry: "Monte a próxima lista a partir do que já tem na despensa, geladeira ou freezer.",
    seasonal: "Veja o que está disponível na feira ou no mercado e ajuste a lista a partir disso.",
  };

  return (
    <details className="ev-card ev-meal-ideas">
      <summary>Ideias para organizar a semana</summary>
      <ul>
        {budget.selected
          .filter((key) => Object.hasOwn(budgetIdeas, key))
          .map((key) => (
            <li key={key}>{budgetIdeas[key]}</li>
          ))}
        {meals.selected
          .filter((key) => Object.hasOwn(routine, key))
          .map((key) => (
            <li key={key}>{routine[key]}</li>
          ))}
        {foodNotes.length > 0 ? (
          <li>
            Use os alimentos que você já consome dentro das suas preferências e orientações. Confira
            os rótulos e confirme os ingredientes com quem preparou a refeição.
          </li>
        ) : (
          <li>
            Uma ideia de almoço para adaptar ao seu gosto é arroz, feijão e legumes que você já usa.
          </li>
        )}
      </ul>
    </details>
  );
}
