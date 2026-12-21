# Central privada de negócios

## Acesso

Abra /admin/negocios com a conta verificada configurada em CONVERSION_ADMIN_EMAILS.
O valor deve conter um único e-mail. As consultas e alterações verificam a identidade no servidor.
A central funciona no navegador do celular e do computador com o backend hospedado.

## Agenda e financeiro

Cadastre projetos, tarefas e lançamentos por projeto. Os lembretes usam o agendador do
Convex e o serviço de e-mail administrativo já configurado. A entrega depende de
CLIENT_URL e das credenciais de envio Resend ou Brevo. Tarefas concluídas não disparam
lembretes pendentes. O resumo diário existente inclui o saldo dos lançamentos.
O saldo é uma estimativa dos valores registrados e não substitui a contabilidade.
Os resumos são limitados a 10.000 lançamentos por mês e 100 projetos adicionais.

## Asaas

A integração fica desligada até configurar ASAAS_BUSINESS_ENABLED=true,
ASAAS_BUSINESS_API_KEY e ASAAS_BUSINESS_WEBHOOK_TOKEN (segredo aleatório de pelo menos
32 caracteres) no ambiente Convex. Nunca coloque esses valores no código ou no navegador.
Configure no Asaas um webhook para a URL HTTPS do deployment Convex, no caminho
/business/asaas, com o mesmo token. Use eventos PAYMENT_RECEIVED, PAYMENT_REFUNDED
e PAYMENT_PARTIALLY_REFUNDED. O servidor consulta a API do Asaas antes de registrar
valores e ignora pagamentos sem referência explícita business:<projeto>:<pedido>.
Exemplo para Evolut: business:evolut:pedido_123. O sistema de checkout precisa gravar
essa referência ao criar a cobrança. A chave deve permitir leitura de cobranças e estornos.
O endpoint é de produção e não cria cobranças. Teste em ambiente isolado antes de ativar.
Os registros repetidos são conciliados pelo identificador do pagamento. Estornos concluídos
são lançados como despesas. Chargebacks, alterações de valores e casos com falha de
conciliação exigem revisão manual. Monitore os logs e a fila de tentativas do Asaas.
Pagamentos antigos não são importados automaticamente.

## Muse

O endpoint GET /business/summary retorna apenas o resumo financeiro mensal e tarefas
futuras, sem dados de saúde, e-mails ou telefones de usuários. Configure MUSE_READ_TOKEN
com um segredo aleatório de pelo menos 32 caracteres no Convex. Envie-o no cabeçalho
Authorization como Bearer. Guarde o segredo no mecanismo seguro do conector.
O token dá acesso de leitura a todos os projetos e às descrições das tarefas.
O campo product inclui sessões e eventos agregados dos últimos sete dias, chamados
aguardando resposta e contagens de feedback. As contagens podem ser limitadas pelos
indicadores capped. Nenhuma mensagem ou identidade de usuário é enviada.
O conector do Muse ainda precisa ser configurado na conta do proprietário. Confira a
compatibilidade do método de autenticação e a eventual revisão exigida pela Meta.
Revogue ou troque o token se houver exposição. Nenhuma integração com Instagram é necessária.

## Publicação

Publique o backend Convex e a aplicação web no mesmo ambiente de teste primeiro.
Valide com a conta administrativa e uma conta comum, confira lembretes e conciliação
em ambiente isolado. Só habilite o webhook de produção após validar referências,
permissões e valores com a conta correta.
