"use client";

import { useState } from "react";
import { Activity, ArrowRight, Droplets, Footprints, LockKeyhole, Medal, Scale, Sparkles, UserRound, Utensils } from "lucide-react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@app-mobile/backend/convex/_generated/api";
import "./member-experience.css";

export type Achievement = FunctionReturnType<typeof api.evolut.getMedalCollections>[number];
type Category = Achievement["category"];
type Level = Achievement["levels"][number];
export type EarnedMedal = { collection: Achievement; level: Level };
const names = { bronze: "Bronze", silver: "Prata", gold: "Ouro" };
const icons = { profile: UserRound, workouts: Activity, water: Droplets, meals: Utensils, weight: Scale, movement: Footprints };
const units: Record<string, string> = {
  training: "treinos finalizados", "training-days": "dias de treino",
  identity: "perfil completo", water: "dias com água registrada", meals: "dias com refeições registradas", weight: "dias com peso registrado",
  steps: "passos acumulados", routes: "rotas salvas",
};

export function earnedMedals(items: Achievement[]): EarnedMedal[] {
  return items.flatMap(collection => collection.levels
    .filter(level => level.unlockedAt !== null).map(level => ({ collection, level })));
}
export const medalKey = ({ collection, level }: EarnedMedal) => `${collection.key}:${level.level}`;

function Emblem({ category, level, unlocked, small = false }: {
  category: Category; level: Level["level"]; unlocked: boolean; small?: boolean;
}) {
  const Icon = icons[category];
  return (
    <span className={`ev-emblem ev-emblem-${category} ev-level-${level} ${unlocked ? "is-earned" : "is-locked"} ${small ? "is-small" : ""}`} aria-hidden="true">
      <span className="ev-emblem-ribbon" />
      <span className="ev-emblem-rim"><span className="ev-emblem-core"><Icon strokeWidth={2.2} /></span></span>
    </span>
  );
}

export function AchievementSpotlight({ items, onOpen }: { items: Achievement[]; onOpen: () => void }) {
  const earned = earnedMedals(items).length;
  const next = items.find(item => item.levels.some(level => level.unlockedAt === null));
  const level = next?.levels.find(level => level.unlockedAt === null);
  return (
    <button type="button" className="ev-achievement-spotlight" onClick={onOpen}>
      <Emblem category={next?.category ?? "workouts"} level={level?.level ?? "gold"} unlocked small />
      <span><small>SUAS CONQUISTAS</small><strong>{next ? `Próxima · ${next.title}` : "Coleção completa"}</strong>
        <span>{earned} de {items.reduce((n, item) => n + item.levels.length, 0)} medalhas conquistadas</span></span>
      <ArrowRight size={20} />
    </button>
  );
}

export function AchievementCelebration({ item, onClose, onOpen }: {
  item: EarnedMedal; onClose: () => void; onOpen: () => void;
}) {
  return (
    <aside className="ev-medal-celebration" aria-label="Nova medalha">
      <Emblem category={item.collection.category} level={item.level.level} unlocked />
      <div role="status"><small>MEDALHA DE {names[item.level.level].toUpperCase()}</small><strong>{item.collection.title}</strong></div>
      <button type="button" onClick={onOpen}>Ver</button>
      <button type="button" onClick={onClose} aria-label="Fechar aviso">×</button>
    </aside>
  );
}

function MedalCard({ item }: { item: Achievement }) {
  const next = item.levels.findIndex(level => level.unlockedAt === null);
  const [selected, setSelected] = useState(next < 0 ? item.levels.length - 1 : next);
  const level = item.levels[selected];
  const unlocked = level.unlockedAt !== null;
  return (
    <article className={`ev-medal-card ${unlocked ? "is-earned" : ""}`}>
      <Emblem category={item.category} level={level.level} unlocked={unlocked} />
      <div className="ev-medal-status">{unlocked ? <><Medal size={14} /> Conquistada</> : <><LockKeyhole size={14} /> A conquistar</>}</div>
      <h2>{item.title}</h2>
      <p>{item.description}</p>
      <div className="ev-medal-levels" aria-label={`Níveis de ${item.title}`}>
        {item.levels.map((entry, index) => <button type="button" key={entry.level}
          className={`ev-level-chip ev-level-${entry.level}`} aria-pressed={selected === index}
          onClick={() => setSelected(index)}>{names[entry.level]}{entry.unlockedAt !== null && " ✓"}</button>)}
      </div>
      <div className="ev-level-goal"><strong>{level.target}</strong> {units[item.key] ?? "registros"}</div>
      <div className="ev-medal-progress" role="progressbar" aria-label={`Progresso em ${names[level.level]}`}
        aria-valuemin={0} aria-valuemax={level.target} aria-valuenow={Math.min(item.progress, level.target)}>
        <span style={{ width: `${Math.min(100, item.progress / level.target * 100)}%` }} />
      </div>
      <small>{unlocked ? `Conquistada em ${new Date(level.unlockedAt!).toLocaleDateString("pt-BR")}` : `${item.progress} / ${level.target}`}</small>
    </article>
  );
}

export default function Achievements({ items }: { items: Achievement[] }) {
  const [filter, setFilter] = useState<"all" | "earned" | "next">("all");
  const earned = earnedMedals(items).length;
  const total = items.reduce((n, item) => n + item.levels.length, 0);
  const visible = items.filter(item => filter === "all" ||
    (filter === "earned" ? item.levels.some(level => level.unlockedAt !== null) : item.levels.some(level => level.unlockedAt === null)));
  return (
    <section className="ev-achievements" aria-labelledby="ev-achievements-title">
      <header className="ev-achievements-hero">
        <div>
          <div className="ev-experience-eyebrow"><Sparkles size={15} /> SUA COLEÇÃO</div>
          <h1 id="ev-achievements-title">Medalhas</h1>
          <p>Avance de bronze a ouro com seus hábitos. Toque em um nível para ver a meta.</p>
          <div className="ev-achievement-progress" role="progressbar" aria-label="Medalhas conquistadas"
            aria-valuemin={0} aria-valuemax={total} aria-valuenow={earned}>
            <span style={{ width: `${total ? earned / total * 100 : 0}%` }} />
          </div>
          <small>{earned} de {total} medalhas conquistadas</small>
        </div>
        <Emblem category="workouts" level="gold" unlocked />
      </header>
      <div className="ev-achievement-filters" aria-label="Filtrar medalhas">
        {([["all", "Todas"], ["earned", "Com conquistas"], ["next", "Em progresso"]] as const).map(([value, label]) => (
          <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>
      <div className="ev-medal-grid">{visible.map(item => <MedalCard key={item.key} item={item} />)}</div>
      {!visible.length && <p className="ev-experience-intro">Nenhuma medalha nesta seleção ainda.</p>}
    </section>
  );
}
