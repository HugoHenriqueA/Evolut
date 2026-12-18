# Login do Evolut Fit

O cadastro por e-mail e senha usa Better Auth, com contas e sessões no Convex. O e-mail do Gmail também pode ser usado no cadastro direto; a senha deve ser criada para o Evolut Fit.

Google, Facebook e Apple são opções independentes. Os botões ficam em configuração até que os respectivos dados sejam cadastrados **no ambiente do Convex**. Nunca coloque segredos em variáveis `NEXT_PUBLIC_*` ou no GitHub.

## Configuração

Defina `SITE_URL` e `CLIENT_URL` no Convex com a origem HTTPS pública do aplicativo. No painel de cada provedor, cadastre a URL de retorno `https://SEU-DOMINIO/api/auth/callback/PROVEDOR`, substituindo `PROVEDOR` por `google`, `facebook` ou `apple`.

| Provedor | Variáveis no Convex |
| --- | --- |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Facebook | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` |
| Apple | `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET` |

No Google, crie um cliente OAuth do tipo aplicativo Web. No Meta for Developers, configure o app e a URL de retorno do Facebook Login. Na Apple, configure um Services ID associado ao App ID e gere o segredo JWT assinado com a chave da Apple. O JWT expira em até seis meses e precisa ser renovado antes do vencimento. Consulte a [guia da Apple do Better Auth](https://better-auth.com/docs/authentication/apple).

Use um domínio HTTPS estável para cadastrar os retornos. Para produção, configure um deployment Convex separado, verificação de e-mail e recuperação de senha antes de abrir o cadastro ao público.

## Recuperação de senha

O cadastro exige oito caracteres, uma letra e um número. Maiúsculas e símbolos são opcionais. Para habilitar links de recuperação, configure no Convex `RESEND_API_KEY` e `AUTH_EMAIL_FROM`, usando um remetente autorizado no Resend com o nome de exibição Evolut Fit. Mantenha a chave em segredo. Sem essas variáveis, a tela informa que a recuperação está indisponível.
