# Lançamento do Evolut Fit

## Situação desta versão

O checkout disponível usa somente o sandbox do Asaas, com compra avulsa de R$ 14,90 por três meses. Não há renovação automática. A confirmação do navegador não libera acesso. O webhook autenticado confirma o pedido. O controle Plus ainda precisa ser revisado em todos os recursos antes de vender.

O aplicativo Android de teste usa o site em uma WebView. Ainda é necessário implementar e validar a integração Google Play Billing para vender recursos digitais na versão distribuída pela loja. Verificar as regras e exceções aplicáveis antes de adicionar qualquer link de pagamento externo no aplicativo.

## Ordem de trabalho

1. Verificar a conta Play Console e os requisitos de teste. Contas pessoais novas podem exigir 12 testadores inscritos continuamente por 14 dias antes de solicitar acesso à produção. A revisão pode levar mais tempo. Se esse requisito se aplicar e o teste ainda não começou, o lançamento público em dezembro pode não ser viável.
2. Validar o Asaas sandbox em homologação, inclusive pagamento, webhook repetido, cancelamento e expiração. Confirmar os eventos e o formato real das respostas com o provedor.
3. Preparar cobrança web em produção com credenciais próprias, validação de valores e vínculo ao pedido. Registrar pagamentos, taxas e estornos de forma idempotente. Testar reconciliação, falhas e reembolso antes de habilitar vendas.
4. Implementar Play Billing no Android e validar compras e renovações no servidor. Configurar produtos e testes de licença no Play Console. Compartilhar a mesma regra de acesso entre os canais.
5. Revisar privacidade, dados de saúde, permissões de localização e declaração de segurança de dados. Testar exclusão de conta, suporte e isolamento entre usuários.
6. Gerar o pacote Android de distribuição assinado e enviar ao teste interno ou fechado. Validar em dispositivos físicos, revisar a ficha da loja e solicitar produção quando elegível.
7. Habilitar vendas e publicação somente após testes e autorização de lançamento. A taxa única do cadastro Play Console é paga no início do cadastro, se ainda não houver conta.

## Verificações automáticas

O workflow `Release checks` executa testes do backend, verificação de tipos web e verificações do Android em pull requests ou por execução manual. Não publica nem cobra.

`node scripts/check-release-readiness.mjs` mostra as pendências documentadas. `node scripts/check-release-readiness.mjs --strict` falha se faltar uma evidência. Registre em `release-evidence.json` uma entrada por chave com `verifiedAt` em ISO 8601 e `reference` apontando para evidência sem dados pessoais ou segredos. O registro depende de verificação humana e não comprova sozinho o estado dos serviços externos.

## Referências

- [Requisitos de teste do Google Play](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Cadastro no Play Console](https://support.google.com/googleplay/android-developer/answer/6112435)
- [Política de pagamentos do Google Play](https://support.google.com/googleplay/android-developer/answer/9858738)
- [Checkout Asaas](https://docs.asaas.com/docs/introdu%C3%A7%C3%A3o-1)
