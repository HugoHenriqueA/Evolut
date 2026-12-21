import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/auth-form.module.css";

export const metadata: Metadata = { title: "Termos de uso | Evolut Fit" };

export default function TermsPage() {
  return <main className="evolut-auth-screen"><article className={`evolut-auth-card ${styles.privacyCard}`}>
    <div className={`${styles.formWrap} ${styles.privacyCopy}`}>
      <h1>Termos de uso do Evolut Fit</h1>
      <p>Versão de 21 de dezembro de 2026.</p>
      <h2>Uso da plataforma</h2>
      <p>O Evolut Fit oferece ferramentas para registrar atividades, alimentação, hidratação e evolução. As informações e sugestões têm finalidade educativa e de organização pessoal. Procure um profissional qualificado para orientação individual de saúde ou exercício.</p>
      <h2>Conta e segurança</h2>
      <p>Informe dados corretos, mantenha sua senha protegida e avise a equipe se suspeitar de acesso indevido. Use a plataforma de forma lícita e respeite a privacidade e os direitos de outras pessoas.</p>
      <h2>Planos e pagamentos</h2>
      <p>Os recursos disponíveis e as condições de cada plano aparecem na página de planos. Antes de uma contratação paga, serão apresentados o preço total, o período, a renovação quando houver e os meios de cancelamento. A contratação depende de confirmação expressa.</p>
      <h2>Privacidade e exclusão</h2>
      <p>Consulte a <Link href="/privacidade">Política de privacidade</Link> para entender o tratamento dos seus dados e exercer seus direitos. Você pode solicitar a exclusão da conta pelos controles disponíveis no aplicativo.</p>
      <h2>Disponibilidade e alterações</h2>
      <p>A plataforma pode passar por manutenção e melhorias. Mudanças relevantes nestes termos serão apresentadas para novo aceite quando necessário. Seus direitos previstos na legislação aplicável permanecem preservados.</p>
      <h2>Atendimento</h2>
      <p>Para dúvidas sobre estes termos ou solicitações relacionadas à conta, escreva para <a href="mailto:privacidade@evolutvida.fit">privacidade@evolutvida.fit</a>.</p>
      <p><Link href="/">Voltar ao Evolut Fit</Link></p>
    </div>
  </article></main>;
}
