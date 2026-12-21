# Revisão antes da publicação

## Termos

A página /termos contém uma minuta. Antes de publicar, confirme a identidade jurídica do fornecedor, endereço e contato de atendimento, política de cancelamento e condições comerciais. Revise a minuta e a política de privacidade com um profissional jurídico familiarizado com o CDC e a LGPD. O aceite da versão é registrado no Convex após autenticação. Contas existentes receberão a etapa de aceite no primeiro acesso após a atualização.

Ao alterar os termos, atualize a versão em packages/backend/convex/terms-version.ts e a data e o conteúdo da página. Revise o efeito do novo aceite sobre contas existentes. A exclusão de conta continua disponível pelos canais de exclusão e privacidade.

## Feedback

O convite aparece após o primeiro dia de uso, no máximo uma vez a cada 24 horas e três vezes em sete dias por navegador. A pessoa pode dispensar os convites nas configurações e enviar ideias manualmente. Novas ideias enviadas pela interface incluem automaticamente o e-mail verificado da conta, visível apenas ao administrador. O cron remove ideias após 90 dias. Ideias antigas preservam a escolha de compartilhamento feita no envio.

## Central de Ajuda

Usuários autenticados com e-mail verificado podem abrir chamados e acompanhar respostas em /ajuda. O administrador responde em /admin/conversao/ajuda. Chamados encerrados são removidos após 180 dias e chamados vinculados são excluídos com a conta.

Avisos de cadastros verificados, exclusões de conta, chamados, ideias, pedidos de contato e alterações financeiras manuais são enviados ao administrador pelo provedor de e-mail configurado no Convex. Os avisos contêm um link ao painel sem dados pessoais do usuário. Eventos do mesmo tipo são agrupados em intervalos de cinco minutos para limitar o volume de e-mails.

Um resumo diário às 08h de Brasília reúne as contagens das últimas 24 horas e os eventos de uso autorizados. As contagens são limitadas a 10.000 registros por grupo. Pagamentos reais ainda dependem de integração com o Asaas e falhas gerais de infraestrutura exigem monitoramento da hospedagem.

Configure CONVERSION_ADMIN_EMAILS, CLIENT_URL e as credenciais de Resend ou Brevo. A caixa de entrada continua disponível se o envio de aviso falhar. Verifique a entrega em homologação com configurações isoladas antes de publicar.

## Financeiro

O painel administrativo registra receitas e despesas inseridas manualmente. O saldo é a diferença dos lançamentos do mês e depende da inclusão de taxas, impostos, estornos e demais custos. Para automatizar, configure o checkout e os webhooks autenticados do Asaas, com deduplicação de eventos e conciliação de estornos. A criação de uma cobrança não confirma recebimento.

## Limites de medição

O navegador não informa de forma confiável uma desinstalação. Ausência de eventos pode indicar inatividade, recusa de análise ou uso em outro dispositivo. O painel não identifica desinstaladores. Para avaliar retenção, use métricas agregadas com consentimento e confirme as capacidades da loja e da versão nativa.

## Verificação

Teste em homologação com conta nova e existente, aceite e recusa dos termos, exclusão de conta, feedback com e sem compartilhamento de e-mail, acesso administrativo e lançamentos financeiros. Confira os convites após os intervalos, a opção de desativar e a experiência com movimento reduzido.
