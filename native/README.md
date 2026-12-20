# Evolut Fit para iPhone e Android

Esta base Expo abre a interface web do Evolut em uma WebView e oferece uma tela nativa para registrar atividades. O GPS usa tarefas de localização do sistema durante uma sessão autorizada. Os pontos ficam no armazenamento local até a revisão e o envio pelo usuário autenticado ao Convex.

## Estado atual

- Caminhada e corrida usam localização em segundo plano, com notificação de serviço no Android e indicador de localização no iOS.
- Pausar, retomar, finalizar e descartar ficam disponíveis na tela nativa. O mapa usa tiles do OpenStreetMap, que recebe a área consultada.
- No iPhone, a contagem final consulta o histórico do pedômetro para os intervalos ativos. No Android, a contagem ao vivo depende do sensor e fica indisponível se o app sair do primeiro plano. A integração com Health Connect permanece pendente.
- Se o sistema encerrar o aplicativo, o rastreamento pode parar. A sessão local é recuperada na próxima abertura quando possível.
- A interface web precisa da alteração `native-movement.ts` e da integração em `MovementScreen.tsx`. A produção web ainda não foi atualizada por esta preparação.

## Testar

Use Node.js compatível com o SDK instalado. Na pasta `native` execute:

```sh
npm ci
npx tsc --noEmit
npx expo lint
npm test
node scripts/check-config.cjs
```

Para GPS em segundo plano, use uma **development build** ou uma build interna instalada. Expo Go não oferece esse teste. Configure um projeto Expo/EAS e execute `npx eas-cli build --profile development --platform ios` ou `--platform android`. No iOS, a distribuição exige credenciais Apple e registro dos dispositivos para distribuição interna. Uma máquina macOS com Xcode também pode gerar uma build local.

Na development build, o botão **Testar GPS nativo** inicia uma caminhada local sem exigir login. Bloqueie a tela, caminhe e abra a atividade para conferir o mapa. Finalize e descarte o teste para apagar os pontos locais.

Para conectar uma build de desenvolvimento a uma versão web que contenha a ponte, defina `EXPO_PUBLIC_EVOLUT_URL` com a origem HTTPS dessa versão antes de iniciar o Metro. O servidor precisa aceitar essa origem para autenticação. Em builds de distribuição, a origem fixa é `https://evolutvida.fit`.

Valide em aparelhos reais com a tela bloqueada por vários minutos, mudança de aplicativo, GPS fraco, permissão negada, pausa, retomada, reinício e salvamento na conta correta. Teste também o fluxo de autenticação e a revisão das lojas. Não publique uma build sem esses testes.

O `npm audit` registrou seis avisos moderados em dependências transitivas do SDK. Revise as atualizações compatíveis antes da distribuição. A correção automática sugerida envolve mudanças de versão principal.
