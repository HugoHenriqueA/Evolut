"use client";

import { Activity, ArrowRight, Clock3, Droplets, Dumbbell, Flame, ListChecks, TrendingDown } from "lucide-react";
import { useState } from "react";

export type HomeScreenData = {
  profile: { name: string; weightKg: number; initialWeightKg: number; goals: { weightKg: number; waterMl: number; calories: number; proteinGrams: number; workoutsPerMonth: number } };
  hydrationTotalMl: number;
  meals: Array<{ calories: number; proteinGrams: number }>;
  workoutsThisMonth: number;
  workouts: Array<{ id: string; name: string; startedAt: number; durationSeconds?: number }>;
  weightLogs: Array<{ id: string; day: string; weightKg: number; createdAt: number }>;
};

export function HomeScreen({ data, onNavigate, onWater, onUndo, onStart }: {
  data: HomeScreenData;
  onNavigate: (screen: "nutrition" | "evolution" | "workouts" | "more") => void;
  onWater: (amountMl: number) => void;
  onUndo: () => void;
  onStart: () => void;
}) {
  const [custom, setCustom] = useState("");
  const calories = data.meals.reduce((sum, meal) => sum + meal.calories, 0);
  const protein = data.meals.reduce((sum, meal) => sum + meal.proteinGrams, 0);
  const { profile } = data;
  const waterTarget = profile.goals.waterMl;
  const waterPercent = waterTarget > 0 ? Math.min(100, Math.round(data.hydrationTotalMl / waterTarget * 100)) : 0;
  const weightDelta = profile.weightKg && profile.initialWeightKg ? profile.weightKg - profile.initialWeightKg : 0;
  const number = (value: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value || 0);

  return <div className="ev-home-original">
    <section className="ev-home-welcome"><span>SEU MOMENTO</span><h1>Bom dia, {profile.name.split(" ")[0] || "atleta"}</h1><p>Pequenos passos constroem grandes mudanças.</p></section>
    <section className="ev-home-weight">
      <div className="ev-home-card-head"><div><span className="ev-home-label">PESO ATUAL</span><strong className="ev-home-weight-value">{profile.weightKg ? number(profile.weightKg) : "—"}<small> kg</small></strong></div><span className={weightDelta <= 0 ? "ev-home-trend positive" : "ev-home-trend"}><TrendingDown size={16}/>{weightDelta ? `${weightDelta > 0 ? "+" : ""}${number(weightDelta)} kg` : "Comece hoje"}</span></div>
      <div className="ev-home-goal"><span>Meta</span><b>{profile.goals.weightKg ? `${number(profile.goals.weightKg)} kg` : "a definir"}</b><span className="ev-home-goal-percent">{profile.weightKg && profile.goals.weightKg ? `${Math.max(0, Math.min(100, Math.round((1 - Math.abs(profile.weightKg - profile.goals.weightKg) / Math.max(profile.weightKg, profile.goals.weightKg)) * 100)))}%` : "—"}</span></div>
      <div className="ev-home-progress"><span style={{ width: `${profile.weightKg && profile.goals.weightKg ? Math.max(0, Math.min(100, (1 - Math.abs(profile.weightKg - profile.goals.weightKg) / Math.max(profile.weightKg, profile.goals.weightKg)) * 100)) : 0}%` }}/></div>
      <button onClick={() => onNavigate("evolution")}>Acompanhar evolução →</button>
    </section>
    <section className="ev-home-section"><div className="ev-home-section-head"><div><span>HOJE</span><h2>Nutrição</h2></div><button onClick={() => onNavigate("nutrition")}>Ver detalhes →</button></div>
      <div className="ev-home-nutrition">
        <article><span><Flame size={17}/></span><small>CALORIAS</small><strong>{number(calories)} <i>/ {number(profile.goals.calories)}</i></strong><div className="ev-home-progress"><span style={{ width: `${profile.goals.calories ? Math.min(100, calories / profile.goals.calories * 100) : 0}%` }}/></div></article>
        <article><span><Activity size={17}/></span><small>PROTEÍNA</small><strong>{number(protein)} <i>/ {number(profile.goals.proteinGrams)} g</i></strong><div className="ev-home-progress"><span style={{ width: `${profile.goals.proteinGrams ? Math.min(100, protein / profile.goals.proteinGrams * 100) : 0}%` }}/></div></article>
      </div>
    </section>
    <section className="ev-home-hydration"><header><div className="ev-home-hydration-title"><span><Droplets size={18}/></span><div><small>HIDRATAÇÃO</small><h3>{number(data.hydrationTotalMl)} ml</h3></div></div><b>{waterPercent}%</b></header><div className="ev-home-progress"><span style={{ width: `${waterPercent}%` }}/></div>
      <div className="ev-home-water-shortcuts">{[200, 300, 500].map((amount) => <button key={amount} onClick={() => onWater(amount)}>+{amount} ml</button>)}</div>
      <label htmlFor="ev-water-custom">Outro valor</label><div className="ev-home-custom"><input id="ev-water-custom" type="number" min="1" max="10000" step="1" inputMode="decimal" placeholder="473" value={custom} onChange={(event) => setCustom(event.target.value)}/><span>ml</span><button disabled={!Number(custom)} onClick={() => { onWater(Number(custom)); setCustom(""); }}>ADICIONAR</button></div>
      <footer><button onClick={onUndo}>Desfazer último</button><small>Meta diária: {number(waterTarget)} ml</small></footer>
    </section>
    <section className="ev-home-workout"><header><div><span className="ev-home-label">PRÓXIMO TREINO</span><h2>Peito + Tríceps</h2></div><DumbbellIcon/></header><div className="ev-home-workout-meta"><span><ListChecks size={15}/> 5 exercícios</span><span><Clock3 size={15}/> ~45 min</span></div><button onClick={onStart}>COMEÇAR TREINO <ArrowRight size={16}/></button></section>
    <section className="ev-home-evolution"><header><div><span>EVOLUÇÃO</span><h2>Peso</h2></div><button onClick={() => onNavigate("evolution")}>30 dias ↓</button></header><div className="ev-home-weight-history">{data.weightLogs.length ? [...data.weightLogs].slice(0, 6).reverse().map((log) => <span key={log.id}><b>{number(log.weightKg)}</b><i style={{ height: `${28 + Math.min(72, log.weightKg)}%` }}/><small>{new Date(`${log.day}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}</small></span>) : <p>Seus registros de peso aparecerão aqui.</p>}</div></section>
    <section className="ev-home-consistency"><header><div><span>CONSISTÊNCIA</span><h2>Este mês</h2></div><button onClick={() => onNavigate("workouts")}>Ver treinos →</button></header><strong>{data.workoutsThisMonth}<small> treinos concluídos</small></strong><p>Meta mensal: {number(profile.goals.workoutsPerMonth)} sessões</p></section>
    <style>{homeStyles}</style>
  </div>;
}

function DumbbellIcon() {
  return <span className="ev-home-dumbbell"><Dumbbell size={20}/></span>;
}

const homeStyles = `
.ev-home-original{display:grid;gap:18px;max-width:1020px;margin:0 auto}.ev-home-welcome{padding:2px 2px 4px}.ev-home-welcome>span,.ev-home-section-head>div>span,.ev-home-evolution header>div>span,.ev-home-consistency header>div>span{font-size:10px;letter-spacing:.16em;color:#a7c94b;font-weight:700}.ev-home-welcome h1{margin:8px 0 5px;font-size:32px;letter-spacing:-.04em}.ev-home-welcome p{margin:0;color:#899389;font-size:13px}.ev-home-weight,.ev-home-hydration,.ev-home-workout,.ev-home-evolution,.ev-home-consistency{border:1px solid #29322a;border-radius:16px;background:#121713;padding:20px}.ev-home-card-head,.ev-home-goal,.ev-home-section-head,.ev-home-hydration header,.ev-home-workout header,.ev-home-evolution header,.ev-home-consistency header{display:flex;align-items:center;justify-content:space-between}.ev-home-label,.ev-home-hydration-title small{display:block;font-size:10px;letter-spacing:.14em;color:#929d91;font-weight:700}.ev-home-weight-value{display:block;font-size:38px;margin-top:8px;letter-spacing:-.05em}.ev-home-weight-value small{font-size:14px;color:#929d91}.ev-home-trend{display:flex;align-items:center;gap:5px;color:#ffbd63;font-size:12px}.ev-home-trend.positive{color:#c3f05d}.ev-home-goal{margin:16px 0 7px;justify-content:flex-start;gap:8px;color:#a0aaa0;font-size:12px}.ev-home-goal b{color:#f1f4ee}.ev-home-goal-percent{margin-left:auto;color:#c3f05d}.ev-home-progress{height:7px;border-radius:9px;background:#273029;overflow:hidden}.ev-home-progress>span{display:block;height:100%;border-radius:inherit;background:#b8f23d}.ev-home-weight>button,.ev-home-section-head>button,.ev-home-evolution header>button,.ev-home-consistency header>button,.ev-home-consistency footer>button{border:0;background:none;color:#c1f259;font-size:11px;cursor:pointer}.ev-home-weight>button{padding:13px 0 0}.ev-home-section{display:grid;gap:12px}.ev-home-section-head h2,.ev-home-evolution h2,.ev-home-consistency h2{margin:4px 0 0;font-size:18px}.ev-home-nutrition{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ev-home-nutrition article{display:grid;gap:8px;padding:15px;border:1px solid #29322a;border-radius:14px;background:#121713}.ev-home-nutrition article>span,.ev-home-hydration-title>span{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#252e1d;color:#c1f259}.ev-home-nutrition small{font-size:9px;letter-spacing:.13em;color:#9aa499}.ev-home-nutrition strong{font-size:21px}.ev-home-nutrition strong i{font-size:12px;font-style:normal;color:#899389;font-weight:500}.ev-home-hydration header{margin-bottom:14px}.ev-home-hydration-title{display:flex;align-items:center;gap:10px}.ev-home-hydration-title h3{margin:4px 0 0;font-size:23px}.ev-home-hydration header>b{font-size:18px;color:#c1f259}.ev-home-water-shortcuts{display:flex;gap:9px;margin:15px 0}.ev-home-water-shortcuts button{padding:9px 14px;border:1px solid #354033;border-radius:9px;background:#1b231b;color:#d8e0d5;font-size:11px;cursor:pointer}.ev-home-hydration label{display:block;margin:7px 0;color:#a4aea3;font-size:10px}.ev-home-custom{display:flex;align-items:center;gap:8px}.ev-home-custom input{min-width:0;flex:1;height:38px;padding:0 11px;border:1px solid #303a31;border-radius:8px;background:#0f1410;color:#f4f6f2}.ev-home-custom>span{margin-left:-30px;color:#8c958c;font-size:10px}.ev-home-custom button,.ev-home-workout>button{display:flex;align-items:center;justify-content:center;gap:8px;padding:11px 14px;border:0;border-radius:9px;background:#b8f23d;color:#18200e;font-size:10px;font-weight:800;cursor:pointer}.ev-home-custom button:disabled{opacity:.45}.ev-home-hydration footer{display:flex;justify-content:space-between;align-items:center;margin-top:12px}.ev-home-hydration footer button{border:0;background:none;color:#a4aea3;font-size:10px;cursor:pointer}.ev-home-hydration footer small{font-size:10px;color:#838e83}.ev-home-workout header h2{margin:6px 0 0;font-size:20px}.ev-home-dumbbell{display:grid;place-items:center;width:40px;height:40px;background:#242d1c;color:#c1f259;border-radius:12px}.ev-home-workout-meta{display:flex;gap:18px;margin:12px 0 16px;color:#a2aca2;font-size:11px}.ev-home-workout-meta span{display:flex;align-items:center;gap:6px}.ev-home-workout>button{width:100%}.ev-home-evolution header{margin-bottom:14px}.ev-home-weight-history{height:130px;display:flex;align-items:end;justify-content:center;gap:22px;border-bottom:1px solid #29322a}.ev-home-weight-history>span{display:flex;align-items:center;flex-direction:column;gap:6px;min-width:35px}.ev-home-weight-history b{font-size:10px}.ev-home-weight-history i{display:block;width:20px;min-height:12px;max-height:88px;border-radius:5px 5px 0 0;background:linear-gradient(#b8f23d,#638a27)}.ev-home-weight-history small{font-size:9px;color:#899389;white-space:nowrap}.ev-home-weight-history p{margin:auto;color:#879287;font-size:11px}.ev-home-consistency>strong{display:block;margin:17px 0 4px;font-size:32px}.ev-home-consistency>strong small{font-size:12px;color:#9aa499;font-weight:500}.ev-home-consistency p{margin:0;color:#899389;font-size:11px}@media(min-width:760px){.ev-home-original{grid-template-columns:1fr 1fr}.ev-home-welcome,.ev-home-section{grid-column:1/-1}.ev-home-weight,.ev-home-hydration,.ev-home-workout,.ev-home-evolution,.ev-home-consistency{min-height:200px}.ev-home-weight-history{height:105px}}@media(max-width:430px){.ev-home-welcome h1{font-size:27px}.ev-home-weight,.ev-home-hydration,.ev-home-workout,.ev-home-evolution,.ev-home-consistency{padding:16px}.ev-home-nutrition{gap:8px}.ev-home-nutrition article{padding:12px}.ev-home-nutrition strong{font-size:17px}.ev-home-water-shortcuts{gap:6px}.ev-home-water-shortcuts button{padding:9px 10px}.ev-home-custom button{font-size:9px;padding:10px}}
`;
