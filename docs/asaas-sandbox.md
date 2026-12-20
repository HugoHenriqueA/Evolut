# Pagamentos de teste com Asaas

O checkout da oferta de lançamento cobra R$ 14,90 uma única vez por três meses de Plus. A confirmação vem do webhook. O retorno do navegador sozinho não ativa o acesso. Neste ambiente, passos e percursos usam a verificação de acesso Plus. Os demais recursos ainda precisam de uma revisão completa de permissões antes de vender planos reais.

## Preparação

1. Crie uma conta em https://sandbox.asaas.com/ e gere uma chave de API de teste com permissão para checkout. A conta sandbox é independente da conta de produção.
2. Use uma implantação Convex de desenvolvimento dedicada e uma URL de preview Vercel terminada em `.vercel.app`. Configure a autenticação do preview para aceitar essa origem. Não use a implantação de produção.
3. Configure no painel dessa implantação Convex as variáveis `ASAAS_SANDBOX_API_KEY`, `ASAAS_SANDBOX_WEBHOOK_TOKEN` (valor aleatório com pelo menos 32 caracteres) e `BILLING_SANDBOX_SITE_URL` (origem HTTPS do preview). Guarde a chave e o token como segredos.
4. No Asaas sandbox, configure um webhook para `https://<deployment>.convex.site/asaas/sandbox-webhook` com o mesmo token e os eventos `CHECKOUT_PAID`, `CHECKOUT_CANCELED` e `CHECKOUT_EXPIRED`.
5. Somente após configurar e validar o destino do webhook, defina `ASAAS_SANDBOX_ENABLED=true` na implantação Convex de desenvolvimento e `NEXT_PUBLIC_BILLING_SANDBOX=true` no preview Vercel correspondente. Publique os dois projetos juntos.
6. Entre no preview, abra `/planos` e teste o checkout. Confirme que o evento de pagamento libera o Plus, que eventos repetidos não estendem o prazo e que cancelamentos não liberam acesso.

## Limites

O código usa exclusivamente a API sandbox. Não há renovação automática. Não habilite vendas reais com esta configuração. Antes do lançamento, valide o controle de acesso de todos os recursos, reembolsos e estornos, conciliação financeira, regras de privacidade e os requisitos de cobrança das lojas para aplicativos distribuídos por elas.

Execute os testes locais com `bun run --cwd packages/backend test`.
