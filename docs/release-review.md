# Revisão antes da publicação

## Termos

A página /termos contém uma minuta. Antes de publicar, confirme a identidade jurídica do fornecedor, endereço e contato de atendimento, política de cancelamento e condições comerciais. Revise a minuta e a política de privacidade com um profissional jurídico familiarizado com o CDC e a LGPD. O aceite da versão é registrado no Convex após autenticação. Contas existentes receberão a etapa de aceite no primeiro acesso após a atualização.

Ao alterar os termos, atualize a versão em packages/backend/convex/terms-version.ts e a data e o conteúdo da página. Revise o efeito do novo aceite sobre contas existentes. A exclusão de conta continua disponível pelos canais de exclusão e privacidade.

## Feedback

O convite aparece após o primeiro dia de uso, no máximo uma vez a cada 24 horas e três vezes em sete dias por navegador. A pessoa pode dispensar os convites nas configurações e enviar ideias manualmente. O e-mail só é exibido ao administrador quando a pessoa escolhe compartilhá-lo. O identificador interno da conta é conservado com a ideia para exclusão e controle de abuso. O cron remove ideias após 90 dias.

## Financeiro

O painel administrativo registra receitas e despesas inseridas manualmente. O saldo é a diferença dos lançamentos do mês e depende da inclusão de taxas, impostos, estornos e demais custos. Para automatizar, configure o checkout e os webhooks autenticados do Asaas, com deduplicação de eventos e conciliação de estornos. A criação de uma cobrança não confirma recebimento.

## Limites de medição

O navegador não informa de forma confiável uma desinstalação. Ausência de eventos pode indicar inatividade, recusa de análise ou uso em outro dispositivo. O painel não identifica desinstaladores. Para avaliar retenção, use métricas agregadas com consentimento e confirme as capacidades da loja e da versão nativa.

## Verificação

Teste em homologação com conta nova e existente, aceite e recusa dos termos, exclusão de conta, feedback com e sem compartilhamento de e-mail, acesso administrativo e lançamentos financeiros. Confira os convites após os intervalos, a opção de desativar e a experiência com movimento reduzido.
