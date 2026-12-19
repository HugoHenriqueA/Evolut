# Checklist de lançamento do Evolut Fit

O endereço público é [evolutvida.fit](https://evolutvida.fit). Use contas de teste para validar cada fluxo antes de abrir o cadastro ao público.

## Contas e segurança

- [x] Preparar confirmação de e-mail com link que expira em uma hora, reenvio limitado e bloqueio de acesso a dados enquanto a confirmação estiver pendente, quando o recurso estiver ativo.
- [ ] Validar envio real para Outlook ou Hotmail, Gmail e um domínio próprio. Conferir entrega, spam, link expirado, reenvio, endereço digitado errado, endereço inexistente e login após a confirmação.
- [x] Ativar a confirmação de e-mail no Convex de produção após validar a página pública e o envio técnico.
- [ ] Validar com uma conta antiga em produção o reenvio e o retorno ao onboarding.
- [x] Verificar o domínio do remetente no Resend e validar o envio para o endereço técnico de simulação.
- [ ] Conferir SPF, DKIM e DMARC e acompanhar rejeições e reclamações. [Guia de entrega do Resend](https://resend.com/docs/knowledge-base/how-do-i-avoid-gmails-spam-folder)
- [ ] Testar isolamento entre duas contas para refeições, água, treinos e respostas do questionário. Revisar rotas e permissões antes de cada lançamento.
- [ ] Testar recuperação de senha, encerramento de sessões e limites de tentativas em produção. Ativar autenticação em duas etapas nas contas administrativas da Vercel, do Convex, do GitHub e do provedor de e-mail.
- [ ] Separar desenvolvimento, testes e produção. Configurar alertas de falha, rotina de atualização de dependências, backups e um teste de restauração.

## Privacidade e saúde

- [ ] Mapear quem tem acesso aos dados e quais informações sobre saúde e acessibilidade são necessárias. Revisar a finalidade, a hipótese legal e o prazo de retenção com orientação especializada. [Orientações da ANPD sobre dados sensíveis](https://www.gov.br/anpd/pt-br/acesso-a-informacao/perguntas-frequentes)
- [ ] Publicar política de privacidade, termos e canal de suporte. Permitir revisão, exportação e exclusão da conta e dos registros. [Direitos dos titulares segundo a ANPD](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados)
- [ ] Conferir se logs, ferramentas de análise e notificações evitam expor senhas, links de confirmação e respostas sobre saúde.
- [ ] Revisar com profissionais a linguagem e o funcionamento de sugestões de alimentação e exercícios para alergias, restrições e condições de saúde.

## Experiência e operação

- [ ] Testar cadastro, confirmação, boas-vindas, questionário, alimentação, água e início e registro de treinos no Safari do iPhone e no Chrome do Android. Incluir conexão lenta e abertura dos links em outro navegador.
- [ ] Testar texto ampliado, leitores de tela, teclado, contraste dos temas e redução de movimento. Revisar as orientações para quem decide pular o questionário.
- [ ] Validar instalação como aplicativo web, atualização de versão e aviso quando o dispositivo estiver sem internet.
- [ ] Antes de cobrar, testar mensalidade, anuidade, renovação, cancelamento, recibos e recuperação de assinaturas no ambiente de testes do provedor de pagamento.
