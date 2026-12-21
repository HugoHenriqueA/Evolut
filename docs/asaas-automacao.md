# Configuração do webhook Asaas de teste

O script configura somente o sandbox. Não cria cobranças e não altera webhooks existentes. As contas e as chaves de teste e produção são independentes.

Configure no ambiente de execução, por um gerenciador de segredos, as variáveis abaixo. Não as inclua no Git ou em mensagens.

- `ASAAS_SANDBOX_API_KEY` com permissão para listar e criar webhooks no sandbox.
- `ASAAS_SANDBOX_WEBHOOK_TOKEN` com 32 a 255 caracteres aleatórios, igual ao token configurado no Convex de homologação.
- `ASAAS_SANDBOX_WEBHOOK_URL` com o endereço HTTPS da implantação de homologação terminado em `/asaas/sandbox-webhook`.
- `ASAAS_WEBHOOK_NOTIFICATION_EMAIL` com o endereço de alertas do responsável.

Execute `node scripts/asaas-sandbox-webhook.mjs` para consultar a configuração sem alterações. Após confirmar que a URL pertence à homologação, `node scripts/asaas-sandbox-webhook.mjs --apply` cria o webhook se ainda não existir. Um webhook existente exige conferência do token no painel. O script não sobrescreve configurações existentes.

No Convex de homologação, configure também `ASAAS_SANDBOX_ENABLED=true` e `BILLING_SANDBOX_SITE_URL` com a origem HTTPS do preview. No preview Vercel correspondente, configure `NEXT_PUBLIC_BILLING_SANDBOX=true`. Não habilite essas variáveis em produção.

Depois teste pagamento fictício, cancelamento, expiração e repetição de webhook. A produção ainda exige chave própria, processamento de estornos, conciliação e revisão das permissões de acesso antes de habilitar vendas.

## Preparação da venda web

O código de `webBilling.ts` prepara o checkout avulso de R$ 14,90 por três meses. A venda fica desativada por padrão. A rota `/asaas/web-webhook` valida o token e o valor do checkout antes de liberar o acesso. Eventos financeiros consultam o pagamento no Asaas antes de associá-lo ao pedido. Estornos e contestações suspendem o acesso.

Antes de habilitar, valide no sandbox o formato real dos eventos e se o pagamento conserva `externalReference`. Sem esse vínculo a conciliação automática de estornos não é garantida. Revise também a separação entre recursos gratuitos e Plus, as regras de estorno parcial, os termos comerciais e a proteção das contas. O aplicativo Android ainda precisa de Google Play Billing para venda na loja.

As variáveis de produção são `ASAAS_WEB_API_KEY`, `ASAAS_WEB_WEBHOOK_TOKEN`, `ASAAS_WEB_SITE_URL` com `https://evolutvida.fit`, `ASAAS_WEB_RECONCILIATION_VERIFIED` e `ASAAS_WEB_ENABLED`. O token deve ser exclusivo e ter ao menos 32 caracteres. Configure o webhook de produção com eventos de checkout, pagamento confirmado/recebido, estorno e contestação. Não reutilize a chave do sandbox. Mantenha as duas flags desligadas até concluir os testes e aprovar a abertura de vendas.

O resumo financeiro web está em `/controle/financeiro` e exige e-mail verificado incluído em `CONVERSION_ADMIN_EMAILS`. Mostra receita bruta e líquido registrado pelo Asaas. O lucro depende também de despesas e impostos. Valores sem conciliação e pedidos estornados exigem revisão.

O script `node scripts/asaas-web-webhook.mjs` consulta webhooks de produção sem alterações. Requer `ASAAS_WEB_API_KEY`, `ASAAS_WEB_WEBHOOK_TOKEN`, `ASAAS_WEBHOOK_NOTIFICATION_EMAIL` e `ASAAS_WEB_WEBHOOK_URL` no ambiente seguro. Após publicar e validar a rota, `--apply-production` cria o webhook ausente. O script não altera webhooks existentes nem cria cobranças.

[Documentação de webhooks Asaas](https://docs.asaas.com/docs/receba-eventos-do-asaas-no-seu-endpoint-de-webhook)
