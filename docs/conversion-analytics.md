# Painel de uso e conversão

O painel fica em `/admin/conversao`. Administradores autorizados encontram o acesso em Mais → Painel de análise. O painel mostra sessões com consentimento, ações e telas utilizadas, etapas do cadastro, motivos de desistência e pedidos voluntários de conversa.

## Configuração

No Convex, `CONVERSION_ADMIN_EMAILS` deve conter um único e-mail verificado. Valores vazios ou com vírgula negam o acesso. Faça o deploy do backend correspondente antes de testar a interface.

Na Vercel, configure as variáveis no ambiente desejado e gere um novo deploy.

- `POSTHOG_PROJECT_KEY` é a chave de ingestão do projeto PostHog.
- `POSTHOG_REGION` aceita `us` ou `eu`, com padrão `us`.
- `GA4_MEASUREMENT_ID` é o ID de medição, como `G-XXXXXXXXXX`.
- `GA4_API_SECRET` é o segredo do Measurement Protocol da propriedade GA4.

Os fornecedores são opcionais. O painel interno usa o Convex e funciona sem essas credenciais. Guarde os segredos no servidor. Configure as propriedades e revise as condições de tratamento antes de habilitar a coleta em produção.

## Leitura dos números

Os eventos são limitados a uma lista de telas e ações. O identificador aleatório dura a sessão do navegador e não inclui nome, e-mail, telefone, localização ou respostas de saúde. A pessoa pode alterar o consentimento em Mais → Configurações ou na política de privacidade. A coleta cobre a interface web, inclusive quando exibida no WebView.

O funil usa sessões que registraram as etapas. Confirmações por e-mail em outro dispositivo podem ficar de fora. A oferta selecionada representa intenção, não pagamento. O sistema atual ainda não confirma pagamentos do Asaas. A conversão financeira precisará de confirmação autenticada do provedor, incluindo tratamento de estornos e duplicatas.

O resumo cobre 7 ou 30 dias e até 10.000 eventos recentes. Eventos internos são removidos após 30 dias. Configure proteção contra abuso e retenção nos fornecedores externos antes de ampliar a audiência.

## Conversas

Na tela de cadastro e na página de planos, a pessoa pode enviar um motivo e autorizar uma conversa por WhatsApp ou ligação. Ela pode indicar um horário em Brasília. O telefone do perfil não concede autorização de contato. O painel exibe os 100 pedidos mais recentes, abre a conversa ou ligação e permite registrar status e horário combinado. O agendamento é manual e não reserva horário em calendário externo.

Pedidos de contato e feedback são removidos após 90 dias. O administrador pode excluir um pedido antes disso. Não use esses números para campanhas sem autorização própria.

## Verificação

1. Em homologação, autorize a análise e navegue pelas telas. Confira as contagens com uma conta administradora.
2. Recuse a análise e confirme que não há chamadas a `/api/analytics`.
3. Envie um pedido de conversa de teste, confira a autorização, abra os links e registre um horário. Exclua o pedido de teste.
4. Confirme que uma conta comum não consegue consultar o painel ou os pedidos.
5. Com as credenciais configuradas, confira eventos de teste no PostHog e no GA4.
