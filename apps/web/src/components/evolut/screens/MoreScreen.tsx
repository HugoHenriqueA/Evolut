"use client";

import { BarChart3, Briefcase, ChevronRight, Footprints, History, LogOut, Medal, Ruler, Settings, Target, Trophy, UserRound } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useState } from "react";
import LocaleNumberInput from "../LocaleNumberInput";
import { WorkoutHistory, type WorkoutsScreenProps } from "./WorkoutsScreen";
import { authClient } from "@/lib/auth-client";
import { useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import AnalyticsConsent from "@/components/analytics-consent";
import { FeedbackSettings } from "@/components/product-feedback";

type Goals = {
  weightKg: number;
  waterMl: number;
  calories: number;
  proteinGrams: number;
  workoutsPerMonth: number;
};
type Profile = {
  name: string;
  weightKg: number;
  initialWeightKg: number;
  heightCm: number;
  goals: Goals;
};
type MorePage = "hub" | "goals" | "settings" | "records" | "history" | "body";
type Workout = WorkoutsScreenProps["recentWorkouts"][number];
const initialGoalFields: Array<{
  key: keyof Goals;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: "weightKg", label: "Meta de peso", unit: "kg", min: 30, max: 300, step: 0.1 },
  { key: "waterMl", label: "Meta de água diária", unit: "ml", min: 500, max: 10000, step: 100 },
  { key: "calories", label: "Meta de calorias", unit: "kcal", min: 800, max: 10000, step: 50 },
  { key: "proteinGrams", label: "Meta de proteína", unit: "g", min: 20, max: 500, step: 1 },
  { key: "workoutsPerMonth", label: "Treinos por mês", unit: "treinos", min: 0, max: 31, step: 1 },
];

export function MoreScreen({
  profile,
  recentWorkouts,
  onEvolution,
  busy,
  onPreferences,
  onProfile,
  onGoals,
  onAchievements,
  onMovement,
  onIdentity,
}: {
  profile: Profile;
  recentWorkouts: Workout[];
  onEvolution: () => void;
  busy: boolean;
  onPreferences: () => void;
  onProfile: (patch: {
    name?: string;
    weightKg?: number;
    initialWeightKg?: number;
    heightCm?: number;
  }) => void;
  onGoals: (goals: Goals) => void;
  onAchievements: () => void;
  onMovement: () => void;
  onIdentity: () => void;
}) {
  const [page, setPage] = useState<MorePage>("hub");
  const isAdmin = useQuery(api.usage.adminAccess);
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(profile.name);
  const [weight, setWeight] = useState(String(profile.weightKg || ""));
  const [initialWeight, setInitialWeight] = useState(String(profile.initialWeightKg || ""));
  const [height, setHeight] = useState(String(profile.heightCm || ""));
  const [goals, setGoals] = useState<Goals>(profile.goals);
  const [feedback, setFeedback] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const fmt = (value: number) =>
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value || 0);

  const openAction = (action: MorePage) => {
    setPage(action);
    if (action === "goals") {
      setGoals(profile.goals);
      setFeedback("");
    }
  };

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw result.error;
      window.location.replace("/");
    } catch {
      setSigningOut(false);
      setSignOutError("Não foi possível sair da conta. Tente novamente.");
    }
  }

  const signOutButton = (
    <>
      <button type="button" className="ev-button ev-button-secondary" onClick={() => void signOut()} disabled={signingOut}>
        <LogOut size={16} aria-hidden="true" /> {signingOut ? "Saindo…" : "Sair da conta"}
      </button>
      {signOutError && <p role="alert">{signOutError}</p>}
    </>
  );

  if (page === "hub")
    return (
      <div className="ev-more">
        <section className="ev-more-welcome">
          <span>MAIS</span>
          <h1>Evolut Fit</h1>
          <p>Acesse outras áreas do aplicativo.</p>
        </section>
        <section className="ev-more-menu" aria-label="Mais áreas do Evolut Fit">
          {isAdmin && <Link href="/admin/negocios" className="ev-more-item">
            <span className="ev-more-icon"><Briefcase size={19} aria-hidden="true" /></span>
            <span className="ev-more-copy"><strong>Central de Negócios</strong><small>Controle financeiro, agenda e projetos</small></span>
          </Link>}
          {isAdmin && <Link href="/admin/conversao" className="ev-more-item">
            <span className="ev-more-icon"><BarChart3 size={19} aria-hidden="true" /></span>
            <span className="ev-more-copy"><strong>Painel de análise</strong><small>Uso, conversão e pedidos de contato</small></span>
          </Link>}
          <a href="/ajuda" className="ev-more-item">
            <span className="ev-more-icon"><ChevronRight size={19} aria-hidden="true" /></span>
            <span className="ev-more-copy"><strong>Central de Ajuda</strong><small>Abra um chamado e acompanhe respostas</small></span>
          </a>
          <Link href="/planos" className="ev-more-item">
            <span className="ev-more-icon"><ChevronRight size={19} aria-hidden="true" /></span>
            <span className="ev-more-copy"><strong>Planos do Evolut Fit</strong><small>Benefícios, preços e oferta de lançamento</small></span>
          </Link>
          <MenuItem icon={<Footprints size={19} />} title="Passos e percursos"
            description="GPS, passos e histórico de atividades" onClick={onMovement} />
          <MenuItem icon={<Medal size={19} />} title="Medalhas"
            description="Suas conquistas e progresso pessoal" onClick={onAchievements} />
          <MenuItem icon={<UserRound size={19} />} title="Perfil pessoal"
            description="Nome, gênero e telefone" onClick={onIdentity} />
          <MenuItem
            icon={<Target size={19} />}
            title="Metas"
            description="Peso, água, calorias, proteína e treinos"
            onClick={() => openAction("goals")}
          />
          <MenuItem
            icon={<Settings size={19} />}
            title="Configurações"
            description="Preferências do aplicativo"
            onClick={() => openAction("settings")}
          />
          <MenuItem
            icon={<Trophy size={19} />}
            title="Recordes"
            description="Melhores resultados nos treinos"
            onClick={() => openAction("records")}
          />
          <MenuItem
            icon={<History size={19} />}
            title="Histórico"
            description="Sessões de treino salvas"
            onClick={() => openAction("history")}
          />
          <MenuItem
            icon={<Ruler size={19} />}
            title="Dados corporais"
            description="Peso, altura e evolução"
            onClick={() => openAction("body")}
          />
        </section>
        <section className="ev-more-account">
          <span className="ev-more-avatar">{profile.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <small>PERFIL</small>
            <strong>{profile.name}</strong>
            <span>
              {profile.heightCm ? `${fmt(profile.heightCm)} cm` : "Altura não informada"} ·{" "}
              {profile.weightKg ? `${fmt(profile.weightKg)} kg` : "Peso não informado"}
            </span>
          </div>
        </section>
        <section className="ev-more-card" aria-label="Conta e privacidade">
          {signOutButton}
          <Link className="ev-button ev-button-secondary" href="/privacidade">Política de privacidade</Link>
        </section>
        <style>{styles}</style>
      </div>
    );

  if (page === "history") {
    return (
      <section className="ev-more">
        <button type="button" className="ev-more-back" onClick={() => setPage("hub")}>‹ Voltar</button>
        <section className="ev-more-welcome"><h1>Histórico de treinos</h1></section>
        <WorkoutHistory recentWorkouts={recentWorkouts} />
        <style>{styles}</style>
      </section>
    );
  }

  if (page === "records" || page === "body") {
    const records = new Map<string, { name: string; weight: number }>();
    if (page === "records") {
      for (const workout of recentWorkouts) {
        if (!workout.completed) continue;
        for (const exercise of workout.exercises) {
          const weight = Math.max(0, ...exercise.sets.filter((set) => set.completed).map((set) => set.weightKg));
          if (weight > (records.get(exercise.exerciseId)?.weight ?? 0)) {
            records.set(exercise.exerciseId, { name: exercise.name, weight });
          }
        }
      }
    }
    return (
      <section className="ev-more">
        <button type="button" className="ev-more-back" onClick={() => setPage("hub")}>‹ Voltar</button>
        <section className="ev-more-welcome">
          <h1>{page === "records" ? "Recordes recentes" : "Dados corporais"}</h1>
        </section>
        {page === "records" ? (
          <div className="ev-more-card">
            {records.size ? (
              <dl>
                {[...records.entries()].sort(([, a], [, b]) => a.name.localeCompare(b.name, "pt-BR")).map(([id, record]) => (
                  <div className="ev-list-row" key={id}><dt>{record.name}</dt><dd>{fmt(record.weight)} kg</dd></div>
                ))}
              </dl>
            ) : <p>Conclua uma série com carga para ver seu recorde aqui.</p>}
            <button type="button" className="ev-button ev-button-secondary" onClick={() => openAction("history")}>Ver histórico de treinos</button>
          </div>
        ) : (
          <div className="ev-more-card">
            <dl>
              <div className="ev-list-row"><dt>Peso atual</dt><dd>{profile.weightKg ? fmt(profile.weightKg) + " kg" : "A informar"}</dd></div>
              <div className="ev-list-row"><dt>Peso inicial</dt><dd>{profile.initialWeightKg ? fmt(profile.initialWeightKg) + " kg" : "A informar"}</dd></div>
              <div className="ev-list-row"><dt>Altura</dt><dd>{profile.heightCm ? fmt(profile.heightCm) + " cm" : "A informar"}</dd></div>
            </dl>
            <button type="button" className="ev-button ev-button-secondary" onClick={() => openAction("goals")}>Editar dados</button>
            <button type="button" className="ev-button ev-button-secondary" onClick={onEvolution}>Ver evolução</button>
          </div>
        )}
        <style>{styles}</style>
      </section>
    );
  }

  if (page === "settings") {
    return (
      <div className="ev-more">
        <button type="button" className="ev-more-back" onClick={() => setPage("hub")}>
          ‹ Voltar
        </button>
        <section className="ev-more-welcome">
          <h1>Configurações</h1>
        </section>
        <section className="ev-more-card">
          <label className="ev-field">
            <span>Aparência</span>
            <select value={theme ?? "system"} onChange={(event) => setTheme(event.target.value)}>
              <option value="system">Usar tema do aparelho</option>
              <option value="light">Claro</option>
              <option value="dark">Escuro</option>
            </select>
          </label>
          <button type="button" className="ev-button ev-button-secondary" onClick={onPreferences}>
            Perfil de alimentação e rotina
          </button>
          <AnalyticsConsent settings />
          <FeedbackSettings />
          {signOutButton}
          <Link className="ev-button ev-button-secondary" href="/privacidade">Política de privacidade</Link>
          <Link className="ev-button ev-button-secondary" href="/excluir-conta">Excluir conta</Link>
        </section>
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="ev-more">
      <button className="ev-more-back" onClick={() => setPage("hub")}>
        ‹ Voltar
      </button>
      <section className="ev-more-welcome">
        <span>OBJETIVOS</span>
        <h1>Suas metas</h1>
        <p>Configure os objetivos que o Evolut Fit usará para acompanhar sua evolução.</p>
      </section>
      <form
        className="ev-more-card"
        onSubmit={(event) => {
          event.preventDefault();
          onGoals(goals);

        }}
      >
        {initialGoalFields.map(({ key, label, unit, min, max, step }) => (
          <label className="ev-more-field" key={key}>
            <span>{label}</span>
            <div>
              <LocaleNumberInput
                min={min}
                max={max}
                decimals={step < 1 ? 1 : 0}
                value={goals[key] || ""}
                placeholder="Sem meta"
                onValueChange={(value) =>
                  setGoals((current) => ({ ...current, [key]: Number(value) || 0 }))
                }
              />
              <i>{unit}</i>
            </div>
          </label>
        ))}
        <button className="ev-more-submit" type="submit" disabled={busy}>
          SALVAR ALTERAÇÕES <Target size={17} />
        </button>
        <p className="ev-more-feedback" aria-live="polite">
          {feedback}
        </p>
      </form>
      <section className="ev-more-info">
        <Target size={21} />
        <div>
          <small>COMO FUNCIONA</small>
          <h2>Essas metas alimentam o Evolut Fit</h2>
          <p>Elas são usadas nos indicadores do seu dia a dia e na evolução do seu progresso.</p>
        </div>
      </section>
      <form
        className="ev-more-card ev-more-profile"
        onSubmit={(event) => {
          event.preventDefault();
          onProfile({
            name: name.trim(),
            weightKg: Number(weight) || 0,
            initialWeightKg: Number(initialWeight) || 0,
            heightCm: Number(height) || 0,
          });
          setFeedback("Perfil atualizado.");
        }}
      >
        <div>
          <small>PERFIL</small>
          <h2>Seus dados pessoais</h2>
        </div>
        <label className="ev-more-field">
          <span>Nome</span>
          <div>
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
        </label>
        <label className="ev-more-field">
          <span>Peso atual</span>
          <div>
            <LocaleNumberInput
              min={0}
              max={1000}
              value={weight}
              onValueChange={setWeight}
            />
            <i>kg</i>
          </div>
        </label>
        <label className="ev-more-field">
          <span>Peso inicial</span>
          <div>
            <LocaleNumberInput
              min={0}
              max={1000}
              value={initialWeight}
              onValueChange={setInitialWeight}
            />
            <i>kg</i>
          </div>
        </label>
        <label className="ev-more-field">
          <span>Altura</span>
          <div>
            <LocaleNumberInput
              min={0}
              max={1000}
              value={height}
              onValueChange={setHeight}
            />
            <i>cm</i>
          </div>
        </label>
        <button className="ev-more-submit" type="submit" disabled={busy}>
          SALVAR PERFIL <ChevronRight size={17} />
        </button>
      </form>
      <style>{styles}</style>
    </div>
  );
}

function MenuItem({
  icon,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      className="ev-more-item"
      type="button"
      onClick={onClick}
    >
      <span className="ev-more-icon">{icon}</span>
      <span className="ev-more-copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <ChevronRight className="ev-more-arrow" size={18} />
    </button>
  );
}

const styles = `
.ev-more{max-width:800px;margin:0 auto;display:grid;gap:16px;color:#f4f6f2}.ev-more-welcome{padding:2px 2px 5px}.ev-more-welcome>span,.ev-more-info small,.ev-more-account small,.ev-more-profile>div small{font-size:10px;letter-spacing:.15em;color:#a7c94b;font-weight:700}.ev-more-welcome h1{margin:7px 0 5px;font-size:31px;letter-spacing:-.04em}.ev-more-welcome p{margin:0;color:#899389;font-size:13px}.ev-more-menu,.ev-more-card,.ev-more-info,.ev-more-account{border:1px solid #29322a;border-radius:15px;background:#121713}.ev-more-menu{overflow:hidden}.ev-more-item{width:100%;display:flex;align-items:center;gap:13px;padding:15px;border:0;border-bottom:1px solid #29322a;background:none;color:inherit;text-align:left;cursor:pointer}.ev-more-item:last-child{border-bottom:0}.ev-more-item:not(:disabled):hover{background:#192119}.ev-more-item:disabled{opacity:.6;cursor:not-allowed}.ev-more-icon{display:grid;place-items:center;width:40px;height:40px;flex:none;border-radius:11px;background:#252e1d;color:#c1f259}.ev-more-copy{display:grid;gap:4px;flex:1}.ev-more-copy strong{font-size:13px}.ev-more-copy small{font-size:10px;color:#919c91}.ev-more-arrow{color:#7e897e}.ev-more-unavailable{font-size:9px;color:#7e897e}.ev-more-account{display:flex;align-items:center;gap:12px;padding:15px}.ev-more-avatar{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#293322;color:#c1f259;font-size:17px;font-weight:700}.ev-more-account div{display:grid;gap:3px}.ev-more-account strong{font-size:13px}.ev-more-account div>span{font-size:10px;color:#929c92}.ev-more-back{justify-self:start;border:0;background:none;color:#c1f259;cursor:pointer;font-size:12px;padding:4px}.ev-more-card{padding:19px;display:grid;grid-template-columns:1fr 1fr;gap:14px}.ev-more-field{display:grid;gap:7px}.ev-more-field>span{font-size:11px;color:#a3ada3}.ev-more-field>div{display:flex;align-items:center;gap:8px;height:42px;padding:0 11px;border:1px solid #303a31;border-radius:9px;background:#0f1410}.ev-more-field input{width:100%;height:100%;border:0;outline:none;background:transparent;color:#f4f6f2;font:inherit}.ev-more-field i{font-size:10px;color:#8d988d;font-style:normal}.ev-more-submit{grid-column:1/-1;display:flex;justify-content:center;align-items:center;gap:9px;margin-top:5px;padding:12px;border:0;border-radius:9px;background:#b8f23d;color:#18200e;font-size:10px;font-weight:800;cursor:pointer}.ev-more-submit:disabled{opacity:.5}.ev-more-feedback{grid-column:1/-1;min-height:15px;margin:0;color:#b8f23d;font-size:11px}.ev-more-info{display:flex;gap:13px;padding:17px;color:#c1f259}.ev-more-info h2,.ev-more-profile h2{margin:5px 0;font-size:15px;color:#f4f6f2}.ev-more-info p{margin:0;color:#929d92;font-size:11px;line-height:1.6}.ev-more-profile>div{grid-column:1/-1}.ev-more-profile>.ev-more-submit{grid-column:1/-1}@media(max-width:520px){.ev-more-card{padding:15px;grid-template-columns:1fr}.ev-more-submit,.ev-more-feedback,.ev-more-profile>div{grid-column:1}.ev-more-item{gap:10px;padding:13px}.ev-more-icon{width:36px;height:36px}.ev-more-unavailable{display:none}}
`;
