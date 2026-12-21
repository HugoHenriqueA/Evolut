import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const evidence = JSON.parse(readFileSync(new URL("docs/release-evidence.json", root), "utf8"));
const required = [
  ["asaasSandbox", "Pagamento e webhook Asaas testados"],
  ["asaasProduction", "Conta, cobrança e estorno Asaas de produção validados"],
  ["entitlements", "Permissões Plus e expiração verificadas"],
  ["playAccount", "Conta Play Console verificada"],
  ["playTesting", "Requisitos de teste da conta Play cumpridos"],
  ["playBilling", "Cobrança Android e validação no servidor testadas"],
  ["privacy", "Privacidade, exclusão e declarações da loja revisadas"],
  ["devices", "Cadastro e fluxos principais testados em dispositivos"],
  ["operations", "Monitoramento, backup e suporte validados"],
];

const missing = required.filter(([key]) => {
  const entry = evidence[key];
  return !(entry && typeof entry.verifiedAt === "string" &&
    Number.isFinite(Date.parse(entry.verifiedAt)) && typeof entry.reference === "string" &&
    entry.reference.trim().length > 0 && Date.parse(entry.verifiedAt) <= Date.now());
});

console.log(`Lançamento: ${required.length - missing.length}/${required.length} verificações registradas.`);
for (const [, label] of missing) console.log(`PENDENTE ${label}`);
if (process.argv.includes("--strict") && missing.length) process.exitCode = 1;
