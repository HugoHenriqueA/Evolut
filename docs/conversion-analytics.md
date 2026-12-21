# Análise de conversão e feedback

O cadastro inclui telefone opcional na etapa de identidade. O usuário pode editar ou remover o número em Mais → Perfil pessoal. O telefone é salvo no perfil do Convex e não é enviado aos fornecedores de análise.

## Configuração

No projeto web da Vercel, configure as variáveis de ambiente nos ambientes desejados e gere um novo deploy.

- `POSTHOG_PROJECT_KEY` é a chave de ingestão do projeto PostHog.
- `POSTHOG_REGION` aceita `us` ou `eu`, com padrão `us`.
- `GA4_MEASUREMENT_ID` é o ID de medição, como `G-XXXXXXXXXX`.
- `GA4_API_SECRET` é o segredo do Measurement Protocol da propriedade GA4.

Cada fornecedor é ativado quando suas credenciais estão presentes. Guarde o segredo no servidor. Configure os projetos e as condições de tratamento de dados antes de habilitar a coleta em produção. As métricas usam um identificador aleatório de sessão, sem nome, e-mail, telefone, localização ou respostas de saúde. O usuário pode recusar a análise e alterar a decisão na política de privacidade. Eventos enviados pelo servidor podem levar algum tempo para aparecer nos painéis dos fornecedores.

No ambiente Convex, defina `CONVERSION_ADMIN_EMAILS` com os e-mails verificados dos administradores separados por vírgula. O painel agregado fica em `/admin/conversao`. O feedback voluntário funciona sem autorização de análise e contém somente a categoria e um identificador aleatório de sessão. O resumo mostra até 2.000 respostas dos últimos 30 dias. Um cron remove respostas com mais de 90 dias.

## Verificação antes de publicar

1. Faça o deploy do backend Convex correspondente à versão web.
2. Em homologação, crie uma conta, informe e edite um telefone, e verifique a validação de números incompletos.
3. Recuse a análise e confirme no painel de rede que não há chamadas a `/api/analytics`. Aceite e confira os eventos com dados de teste nas plataformas.
4. Envie feedback na tela de cadastro e confira o resumo com um administrador autorizado. Confirme que outra conta não consegue ver os totais.
5. Revise a política de privacidade e as configurações de retenção e transferência dos fornecedores. Não use o telefone para campanhas ou WhatsApp sem definir uma finalidade e obter a autorização necessária.
