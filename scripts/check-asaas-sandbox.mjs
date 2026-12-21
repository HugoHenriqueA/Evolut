import { randomUUID } from "node:crypto";
import { paidPlans } from "../apps/web/src/lib/plans.ts";

const sandboxUrl = "https://api-sandbox.asaas.com/v3";
const referencePrefix = "evolut-sandbox-";
const paidStatuses = new Set(["CONFIRMED", "RECEIVED", "RECEIVED_IN_CASH"]);
const [operation, paymentId] = process.argv.slice(2);
const key = process.env.ASAAS_SANDBOX_API_KEY?.trim();
const customer = process.env.ASAAS_SANDBOX_CUSTOMER_ID?.trim();

async function request(method, path, payload) {
  const response = await fetch(sandboxUrl + path, {
    method,
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "user-agent": "EvolutFit-Sandbox/1.0",
      access_token: key,
    },
    body: payload === undefined ? undefined : JSON.stringify(payload),
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    const codes = (result?.errors ?? []).map(item => item.code).filter(code => /^[\w-]+$/.test(code)).join(", ");
    throw new Error(method + " " + path + " retornou HTTP " + response.status + (codes ? " (" + codes + ")" : ""));
  }
  return response.json();
}

async function cancelSubscription(subscriptionId) {
  const result = await request("DELETE", "/subscriptions/" + subscriptionId);
  if (result.deleted !== true) throw new Error("O Asaas não confirmou o cancelamento de " + subscriptionId);
}

async function prepare() {
  const dueDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo", dateStyle: "short" }).format(new Date());
  const reference = referencePrefix + randomUUID();
  const plan = paidPlans[0];
  const common = { customer, nextDueDate: dueDate, billingType: "PIX" };
  let monthly;
  let yearly;
  try {
    monthly = await request("POST", "/subscriptions", {
      ...common, cycle: "MONTHLY", value: plan.monthly / 100, description: "Evolut sandbox mensal", externalReference: reference + "-monthly",
    });
    yearly = await request("POST", "/subscriptions", {
      ...common, cycle: "YEARLY", value: plan.yearly / 100, description: "Evolut sandbox anual", externalReference: reference + "-yearly",
    });
    const monthlyPayments = await request("GET", "/subscriptions/" + monthly.id + "/payments");
    const yearlyPayments = await request("GET", "/subscriptions/" + yearly.id + "/payments");
    const monthlyPayment = monthlyPayments.data.find(payment => payment.status === "PENDING" && payment.value === plan.monthly / 100);
    const yearlyPayment = yearlyPayments.data.find(payment => payment.status === "PENDING" && payment.value === plan.yearly / 100);
    if (!monthlyPayment || !yearlyPayment) throw new Error("As primeiras cobranças das duas assinaturas não foram encontradas com os valores esperados.");
    await cancelSubscription(yearly.id);
    console.log(JSON.stringify({ monthly: monthly.id, monthlyPayment: monthlyPayment.id, yearly: yearly.id, yearlyCanceled: true }));
    console.log("Confirme o pagamento Pix mensal na conta Sandbox e execute estornar com o ID da cobrança.");
  } catch (error) {
    for (const subscription of [yearly, monthly]) {
      if (subscription?.id) await cancelSubscription(subscription.id).catch(() => console.error("Verifique a assinatura de teste " + subscription.id));
    }
    throw error;
  }
}

async function refund() {
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId ?? "")) throw new Error("Informe um ID de cobrança Sandbox.");
  const payment = await request("GET", "/payments/" + paymentId);
  if (payment.customer !== customer || !/^sub_[A-Za-z0-9]+$/.test(payment.subscription ?? "")) {
    throw new Error("Cobrança fora da assinatura de teste.");
  }
  const subscription = await request("GET", "/subscriptions/" + payment.subscription);
  if (!subscription.externalReference?.startsWith(referencePrefix) || subscription.cycle !== "MONTHLY") {
    throw new Error("A assinatura não pertence à validação do Evolut.");
  }
  const result = paidStatuses.has(payment.status)
    ? await request("POST", "/payments/" + paymentId + "/refund", { description: "Homologação Evolut" })
    : payment;
  if (result.status === "REFUND_REQUESTED") {
    console.log("Estorno em processamento. Verifique novamente com o mesmo ID após o provedor atualizar o pagamento.");
    return;
  }
  if (result.status !== "REFUNDED") throw new Error("A cobrança não está estornada. Estado atual: " + result.status);
  await cancelSubscription(subscription.id);
  console.log(JSON.stringify({ payment: paymentId, refund: result.status, monthlyCanceled: true }));
}

try {
  if (!key || !/^cus_[A-Za-z0-9]+$/.test(customer ?? "")) {
    throw new Error("Configure ASAAS_SANDBOX_API_KEY e ASAAS_SANDBOX_CUSTOMER_ID com dados exclusivos do ambiente Sandbox.");
  }
  if (operation === "preparar") await prepare();
  else if (operation === "estornar") await refund();
  else throw new Error("Use preparar ou estornar <id-da-cobranca>.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
