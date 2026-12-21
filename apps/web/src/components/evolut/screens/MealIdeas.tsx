import { useState } from "react";
import { dayKey, weekDates } from "../ActivityWeek";
import { getMealPlan } from "../intake-plan";
import { readIntakeChoices, type NutritionIntakeResponses } from "./NutritionIntakeQuestionnaire";

export default function MealIdeas({ intake, day }: { intake: NutritionIntakeResponses; day: string }) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const week = weekDates(day);
  const currentDay = selectedDay && week.some((date) => dayKey(date) === selectedDay) ? selectedDay : day;
  const setup = intake.setup;
  if (setup?.status !== "complete") return null;
  const { budget, meals } = readIntakeChoices(intake);
  const plan = getMealPlan(intake, currentDay);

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
    <section className="ev-card ev-meal-ideas" aria-labelledby="ev-meal-plan-heading">
      <h2 id="ev-meal-plan-heading">{plan.needsReview ? "Planeje suas refeições" : "Cardápio sugerido"}</h2>
      {plan.needsReview ? (
        <p>Organize no diário refeições e ingredientes que você já conhece e segue com orientação profissional.</p>
      ) : (
        <>
          <p>Veja ideias diferentes ao longo da semana, de acordo com suas preferências.</p>
          <div className="ev-meal-week" role="group" aria-label="Dia do cardápio">
            {week.map((date, index) => {
              const key = dayKey(date);
              const label = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][index];
              return <button key={key} type="button" className="ev-button ev-button-secondary" aria-pressed={key === currentDay} onClick={() => setSelectedDay(key)}>{label}</button>;
            })}
          </div>
          <div className="ev-meal-plan">
            {plan.ideas.map((idea) => (
              <article key={idea.time}>
                <h3>{idea.time}</h3>
                <p>{idea.ingredients}</p>
              </article>
            ))}
          </div>
        </>
      )}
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
        {foodNotes.length > 0 && (
          <li>
            Confira ingredientes, rótulos e forma de preparo. Em caso de alergia, confira também
            as advertências de contaminação cruzada.
          </li>
        )}
      </ul>
    </section>
  );
}
