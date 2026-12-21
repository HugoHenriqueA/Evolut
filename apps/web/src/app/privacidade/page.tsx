import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/auth-form.module.css";
import AnalyticsConsent from "@/components/analytics-consent";

export const metadata: Metadata = {
  title: "Política de privacidade | Evolut Fit",
};

export default function PrivacidadePage() {
  const contact = "privacidade@evolutvida.fit";
  const controller = "Hugo Henrique";

  return (
    <main className="evolut-auth-screen">
      <article className={`evolut-auth-card ${styles.privacyCard}`}>
        <div className={`${styles.formWrap} ${styles.privacyCopy}`}>
          <h1>Política de privacidade do Evolut Fit</h1>
          <p>{controller} é o controlador dos dados do Evolut Fit. Para entrar em contato, escreva para <a href={`mailto:${contact}`}>{contact}</a>.</p>

          <h2>Conta, diário e atividade</h2>
          <p>Usamos nome e e-mail para criar e identificar a conta, confirmar o endereço e recuperar o acesso. A senha é armazenada em forma de hash. Cookies de sessão e registros técnicos de acesso ajudam a autenticar a conta, manter o serviço disponível e prevenir abuso.</p>
          <p>Para mostrar seu diário, metas e evolução, guardamos o que você decide registrar, como perfil, dados corporais, alimentos, água, treinos, passos e atividades. Se você autorizar os sensores, o aparelho pode calcular passos e distância. Se escolher salvar um percurso, armazenamos pontos de localização e horários vinculados à sua conta. Você pode revogar a permissão de localização e movimento nas configurações do aparelho ou navegador.</p>

          <h2>Dados opcionais e bases legais</h2>
          <p>O telefone informado no perfil é opcional e pode ser alterado ou removido nas configurações de identidade. Não o usamos para marketing sem autorização específica.</p>
          <p>Tratamos os dados necessários à conta e às funções que você solicita para prestar o serviço. Podemos tratar dados para cumprir obrigações legais e exercer direitos. Os registros técnicos necessários à segurança e à prevenção de abuso servem a essas finalidades.</p>
          <p>Condições de saúde, alergias e informações de acessibilidade podem revelar dados sensíveis. O perfil de alimentação e rotina é opcional. Quando você inclui essas informações, pedimos consentimento específico para guardá-las e usá-las na organização do diário e na personalização de sugestões. Você pode pular o perfil, mudar suas escolhas ou retirar o consentimento apagando as respostas em <strong>Mais → Configurações → Perfil de alimentação e rotina</strong> ou escrevendo ao canal de privacidade.</p>

          <h2>Fornecedores e transferência internacional</h2>
          <p>Se você autorizar a análise de uso, registramos telas e ações selecionadas com um identificador aleatório de sessão. Podemos enviá-los ao PostHog e ao Google Analytics quando configurados. Não incluímos nome, e-mail, telefone ou dados de saúde nesses eventos. Os registros internos de uso são excluídos após 30 dias. Você pode retirar a autorização abaixo.</p>
          <p>O feedback voluntário registra a categoria escolhida e um identificador aleatório temporário por até 90 dias. Se você pedir uma conversa, guardamos separadamente seu telefone, a autorização e o horário preferido para responder por WhatsApp ou ligação sobre esse feedback. O pedido pode ser excluído antes desse prazo pelo canal de privacidade.</p>
          <p>Ao enviar uma ideia pelo aplicativo, guardamos o texto, o identificador e o e-mail verificado da conta por até 90 dias para administrar o feedback. O administrador pode consultar o e-mail para responder sobre a ideia. Você pode desativar os convites de feedback nas configurações.</p>
          <p>Na Central de Ajuda, guardamos seu e-mail, assunto e mensagens para atender ao chamado. Chamados encerrados são removidos após 180 dias. Você pode solicitar exclusão antes pelo canal de privacidade.</p>
          <AnalyticsConsent settings />
          <p>A Vercel hospeda o aplicativo e o Convex mantém a autenticação e os registros. A entrega de e-mails de confirmação e recuperação usa Resend ou Brevo, conforme o provedor configurado. A busca de alimentos consulta MapaNutri e Open Food Facts. A previsão consulta Open-Meteo e pode usar BigDataCloud para identificar a cidade a partir da sua localização. Os mapas consultam o OpenStreetMap para obter imagens da área exibida.</p>
          <p>Essas consultas podem enviar ao fornecedor o endereço IP e, conforme a função, o termo buscado, a localização aproximada solicitada ao serviço de clima ou a área do mapa. Fornecedores podem processar dados fora do Brasil. Escreva para o canal de privacidade para saber quais dados foram compartilhados e obter informações sobre o destino e as salvaguardas aplicáveis.</p>

          <h2>Conservação e exclusão</h2>
          <p>Os registros da conta são mantidos enquanto necessários ao serviço. Ao excluir a conta, o aplicativo inicia a remoção dos registros vinculados. Informações sujeitas a obrigações legais ou necessárias para o exercício de direitos podem ser conservadas pelo período aplicável. Dados deixados no navegador, como registros de uma versão antiga, podem ser removidos nas configurações de armazenamento do próprio navegador.</p>
          <p><Link href="/excluir-conta">Excluir conta e dados vinculados</Link></p>

          <h2>Seus direitos</h2>
          <p>Você pode pedir confirmação e acesso aos dados, correção, informação sobre compartilhamento, anonimização, bloqueio ou exclusão quando aplicável, portabilidade conforme a regulamentação, retirada do consentimento e revisão de decisões automatizadas nas hipóteses previstas em lei.</p>
          <p>Envie a solicitação para <a href={`mailto:${contact}`}>{contact}</a>. Podemos verificar sua identidade para proteger seus dados. Você também pode procurar a Autoridade Nacional de Proteção de Dados (ANPD) pelos canais oficiais.</p>
          <p className={styles.switch}><Link href="/">Voltar ao Evolut Fit</Link></p>
        </div>
      </article>
    </main>
  );
}
