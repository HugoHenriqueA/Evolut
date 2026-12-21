"use client";

import { useState } from "react";
import { useConvex } from "convex/react";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { Download } from "lucide-react";

type Category = FunctionArgs<typeof api.evolut.getExportPage>["category"];

const categories = {
  profile: "perfil",
  nutritionPreferences: "preferenciasAlimentares",
  water: "hidratacao",
  meals: "refeicoes",
  workouts: "treinos",
  weight: "pesagens",
  foodCatalog: "alimentosCadastrados",
  activities: "atividades",
  routes: "percursosGPS",
  challengeMemberships: "participacoesEmDesafios",
} satisfies Record<Category, string>;

export default function AccountExportButton() {
  const convex = useConvex();
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function download() {
    if (status === "loading") return;
    setStatus("loading");
    try {
      const { id, ...account } = await convex.query(api.evolut.getExportAccount, {});
      const exportedAt = new Date().toISOString();
      const parts = ['{"versao":1,"exportadoEm":', JSON.stringify(exportedAt), ',"conta":', JSON.stringify(account)];
      for (const category of Object.keys(categories) as Category[]) {
        parts.push(',"' + categories[category] + '":[');
        let cursor: string | null = null;
        let hasRecords = false;
        do {
          const result: FunctionReturnType<typeof api.evolut.getExportPage> = await convex.query(api.evolut.getExportPage, { accountId: id, category, cursor });
          if (result.records.length > 0) {
            if (hasRecords) parts.push(",");
            parts.push(JSON.stringify(result.records).slice(1, -1));
            hasRecords = true;
          }
          cursor = result.done ? null : result.cursor;
        } while (cursor !== null);
        parts.push("]");
      }
      parts.push("}");
      const url = URL.createObjectURL(new Blob(parts, { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "evolut-meus-dados-" + exportedAt.slice(0, 10) + ".json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <button type="button" className="ev-button ev-button-secondary"
        disabled={status === "loading"} onClick={() => void download()}>
        <Download size={16} aria-hidden="true" />
        {status === "loading" ? "Preparando seus dados…" : "Baixar meus dados"}
      </button>
      {status === "done" && <p role="status">Arquivo preparado. Guarde-o em local seguro.</p>}
      {status === "error" && <p role="alert">Não foi possível baixar seus dados. Tente novamente ou use o canal de privacidade.</p>}
    </>
  );
}
