import EvolutEntry from "@/components/evolut/EvolutEntry";

export default async function Home({ searchParams }: { searchParams: Promise<{ cadastro?: string }> }) {
  const { cadastro } = await searchParams;
  return <EvolutEntry initialMode={cadastro === "1" ? "sign-up" : "sign-in"} />;
}
