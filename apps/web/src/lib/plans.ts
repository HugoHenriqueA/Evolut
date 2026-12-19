const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function planPrice(cents: number) {
  return currency.format(cents / 100);
}

export const launchOffer = { price: 1490, months: 3 };
export const signupPlanCallback = "/planos?cadastro=pendente";

export const paidPlans = [
  {
    name: "Essencial",
    monthly: 1490,
    yearly: 11990,
    summary: "Planeje sua alimentação e acompanhe sua evolução.",
    benefits: [
      "Tudo do Gratuito",
      "Cardápio sugerido com base no questionário",
      "Diário de alimentação por data e evolução do peso",
    ],
  },
  {
    name: "Plus",
    monthly: 1990,
    yearly: 17990,
    summary: "Reúna alimentação, treinos e atividades em um só lugar.",
    benefits: [
      "Tudo do Essencial",
      "Treinos sugeridos por objetivo, experiência e local",
      "Passos estimados e percursos por GPS",
      "Medalhas e histórico de atividades",
    ],
  },
] as const;
