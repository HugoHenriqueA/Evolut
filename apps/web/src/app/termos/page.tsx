import type { Metadata } from "next";
import Link from "next/link";
import { WindowClose, WindowLink } from "@/components/window-navigation";
import { termsVersion } from "@app-mobile/backend/convex/registrationDetails";
import styles from "@/components/auth-form.module.css";

export const metadata: Metadata = { title: "Termos e Condições de Uso | Evolut Fit" };

const revised = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" })
  .format(new Date(termsVersion + "T12:00:00Z"));

export default function TermsPage() {
  return (
    <main className="evolut-auth-screen">
      <article className={"evolut-auth-card " + styles.privacyCard}>
        <div className={styles.formWrap + " " + styles.privacyCopy}>
          <header className="evolut-window-title">
            <h1>Termos e Condições de Uso do Evolut Fit</h1>
            <WindowClose label="Fechar termos de uso" />
          </header>
          <p>Versão de {revised}. O Evolut Fit é oferecido por Hugo Henrique. Para falar sobre a conta ou o serviço, escreva para <a href="mailto:privacidade@evolutvida.fit">privacidade@evolutvida.fit</a>.</p>

          <h2>Conta e uso do aplicativo</h2>
          <p>O Evolut Fit ajuda a organizar treinos, alimentação, hidratação e atividades. No cadastro, informe os seus próprios dados, um e-mail ao qual você tenha acesso e um celular com DDD para comunicações sobre a conta e o atendimento. Guarde sua senha, mantenha seus dados atualizados e avise o suporte se perceber acesso indevido.</p>

          <h2>Treinos, alimentação e saúde</h2>
          <p>As fichas, ideias de refeições e estimativas de tempo, distância ou calorias são referências gerais. Elas podem variar e não substituem avaliação, diagnóstico ou acompanhamento profissional. Leve em conta suas condições, alergias e restrições antes de seguir sugestões. O aplicativo não é um serviço de atendimento de urgência e não garante resultados de saúde ou emagrecimento.</p>

          <h2>Desafios e conteúdo compartilhado</h2>
          <p>Entrar em um desafio em grupo é opcional. Quem participa do mesmo grupo pode ver seu apelido e os dias contabilizados no desafio. Compartilhe convites e cartões com quem você escolher. Use o serviço com respeito e não tente acessar contas alheias, fraudar registros ou expor dados de terceiros sem autorização.</p>

          <h2>Planos e cobranças</h2>
          <p>Nesta fase, o cadastro é gratuito e as assinaturas pagas estão em preparação. Quando houver contratação paga, o preço total, o período, a renovação, a forma de pagamento e o cancelamento serão informados antes da confirmação. A criação da conta não autoriza cobrança. Quando aplicável, o consumidor pode exercer o direito de arrependimento em até sete dias nas contratações à distância, pelo canal de atendimento ou pelo meio usado para contratar.</p>

          <h2>Privacidade e encerramento</h2>
          <p>A <WindowLink href="/privacidade">Política de Privacidade</WindowLink> explica como os dados são usados, as escolhas do usuário e os canais para exercer seus direitos. Você pode pedir suporte e <WindowLink href="/excluir-conta">excluir sua conta</WindowLink> pelo aplicativo. O aceite destes termos não autoriza mensagens promocionais nem substitui autorizações específicas quando elas forem necessárias.</p>

          <h2>Mudanças e direitos do consumidor</h2>
          <p>Se houver mudanças relevantes nestes termos, a nova versão e sua data ficarão disponíveis no aplicativo. Quando necessário, será solicitado novo aceite. Estes termos seguem a legislação brasileira e preservam os direitos previstos em lei, inclusive os de reclamação, reembolso quando devido e acesso aos canais de defesa do consumidor.</p>
          <p className={styles.switch}><Link href="/">Voltar ao Evolut Fit</Link></p>
        </div>
      </article>
    </main>
  );
}
