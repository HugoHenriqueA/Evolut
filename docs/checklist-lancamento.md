# Checklist de lançamento do Evolut Fit

O endereço público é [evolutvida.fit](https://evolutvida.fit). Use contas de teste para validar cada fluxo antes de abrir o cadastro ao público.

## Contas e segurança

- [x] Preparar confirmação de e-mail com link que expira em uma hora, reenvio limitado e bloqueio de acesso a dados enquanto a confirmação estiver pendente, quando o recurso estiver ativo.
- [x] Confirmar no Resend a entrega de confirmação e recuperação em uma caixa de teste do Gmail.
- [ ] Validar envio para Outlook ou Hotmail e uma caixa em domínio próprio. Conferir caixa de entrada, spam, link expirado, reenvio e endereço digitado errado ou inexistente.
- [x] Ativar a confirmação de e-mail no Convex de produção após validar a página pública e o envio técnico.
- [ ] Validar com uma conta antiga em produção o reenvio e o retorno ao onboarding.
- [x] Verificar o domínio do remetente no Resend e validar o envio para o endereço técnico de simulação.
- [x] Conferir SPF e DKIM no Resend e o registro DMARC público do domínio. O DMARC está em modo de monitoramento.
- [ ] Acompanhar rejeições, reclamações e eventos de autenticação do remetente. [Guia de entrega do Resend](https://resend.com/docs/knowledge-base/how-do-i-avoid-gmails-spam-folder)
- [x] Validar em produção com duas contas descartáveis o isolamento de água, refeições, treinos, questionário e exportação. As tentativas de editar treino ou excluir refeição da outra conta foram rejeitadas.
- [x] Testar em produção com conta descartável a confirmação, recuperação de senha, recusa de reutilização do token e login com a nova senha.
- [x] Validar em produção que a recuperação encerra duas sessões da conta, revoga o acesso pelos tokens anteriores do Convex e permite entrar com a senha nova.
- [x] Confirmar que o endpoint de reenvio responde de forma genérica para endereço desconhecido e limita a quarta solicitação dentro do mesmo minuto.
- [ ] Conferir autenticação em duas etapas nas contas administrativas da Vercel, do Convex, do GitHub e do provedor de e-mail.
- [ ] Separar desenvolvimento, testes e produção. Configurar alertas de falha, rotina de atualização de dependências, backups e um teste de restauração.

## Privacidade e saúde

- [ ] Mapear quem tem acesso aos dados e quais informações sobre saúde e acessibilidade são necessárias. Revisar a finalidade, a hipótese legal e o prazo de retenção com orientação especializada. [Orientações da ANPD sobre dados sensíveis](https://www.gov.br/anpd/pt-br/acesso-a-informacao/perguntas-frequentes)
- [x] Publicar política de privacidade, termos, canal de suporte, download dos dados via Mais e exclusão da conta. O download foi validado no Chrome com janela móvel e uma conta descartável. [Direitos dos titulares segundo a ANPD](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados)
- [ ] Conferir se logs, ferramentas de análise e notificações evitam expor senhas, links de confirmação e respostas sobre saúde.
- [ ] Revisar com profissionais a linguagem e o funcionamento de sugestões de alimentação e exercícios para alergias, restrições e condições de saúde.

## Experiência e operação

- [ ] Testar cadastro, confirmação, boas-vindas, questionário, alimentação, água e início e registro de treinos no Safari do iPhone e no Chrome do Android. Incluir conexão lenta e abertura dos links em outro navegador.
- [ ] Testar texto ampliado, leitores de tela, teclado, contraste dos temas e redução de movimento. Revisar as orientações para quem decide pular o questionário.
- [ ] Validar instalação como aplicativo web, atualização de versão e aviso quando o dispositivo estiver sem internet.
- [ ] Antes de cobrar, testar mensalidade, anuidade, renovação, cancelamento, recibos e recuperação de assinaturas no ambiente de testes do provedor de pagamento.

## Homologação no Asaas

O checkout do Evolut ainda está em preparação. A conta comum do Asaas e o Sandbox têm cadastros e credenciais próprios. [Guia oficial do Sandbox](https://docs.asaas.com/docs/sandbox)

O titular inicia com [Criar conta Sandbox](https://sandbox.asaas.com/onboarding/createAccount?customerSignUpOriginChannel=HOME), define a própria senha, aceita os termos do Asaas e conclui a verificação solicitada. Depois, configure um cliente exclusivo de teste e as variáveis locais ASAAS_SANDBOX_API_KEY e ASAAS_SANDBOX_CUSTOMER_ID.

1. Execute **bun scripts/check-asaas-sandbox.mjs preparar** para criar uma assinatura mensal e outra anual, conferir as primeiras cobranças e cancelar a anual.
2. Confirme a cobrança Pix mensal na interface do Sandbox.
3. Execute **bun scripts/check-asaas-sandbox.mjs estornar ID-DA-COBRANÇA** para solicitar ou verificar o estorno e cancelar a assinatura mensal quando o estorno estiver concluído.

Esse roteiro verifica operações do provedor. A integração do checkout, os eventos de renovação e a emissão de recibos dependem da homologação do fluxo completo após a conexão do Sandbox.
