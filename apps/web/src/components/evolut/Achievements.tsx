"use client";

import { useState } from "react";
import { Activity, ArrowRight, Droplets, LockKeyhole, Medal, Scale, Sparkles, UserRound, Utensils } from "lucide-react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@app-mobile/backend/convex/_generated/api";
import "./member-experience.css";

export type Achievement = FunctionReturnType<typeof api.evolut.getAchievements>[number];
type Category = Achievement["category"];

const icons = { profile: UserRound, workouts: Activity, water: Droplets, meals: Utensils, weight: Scale };

function Emblem({ category, unlocked, small = false }: { category: Category; unlocked: boolean; small?: boolean }) {
  const Icon = icons[category];
  return (
    <span className={`ev-emblem ev-emblem-${category} ${unlocked ? "is-earned" : "is-locked"} ${small ? "is-small" : ""}`} aria-hidden="true">
      <span className="ev-emblem-ribbon" />
      <span className="ev-emblem-rim"><span className="ev-emblem-core"><Icon strokeWidth={2.2} /></span></span>
    </span>
  );
}

export function AchievementSpotlight({ items, onOpen }: { items: Achievement[]; onOpen: () => void }) {
  const earned = items.filter(item => item.unlockedAt !== null).length;
  const next = items.find(item => item.unlockedAt === null);
  return (
    <button type="button" className="ev-achievement-spotlight" onClick={onOpen}>
      <Emblem category={next?.category ?? "profile"} unlocked small />
      <span><small>SUAS CONQUISTAS</small><strong>{next ? `Próxima medalha · ${next.title}` : "Coleção completa"}</strong>
        <span>{earned} de {items.length} medalhas conquistadas</span></span>
      <ArrowRight size={20} />
    </button>
  );
}

export function AchievementCelebration({ item, onClose, onOpen }: {
  item: Achievement; onClose: () => void; onOpen: () => void;
}) {
  return (
    <aside className="ev-medal-celebration" aria-label="Nova medalha">
      <Emblem category={item.category} unlocked />
      <div role="status"><small>MEDALHA CONQUISTADA</small><strong>{item.title}</strong></div>
      <button type="button" onClick={onOpen}>Ver</button>
      <button type="button" onClick={onClose} aria-label="Fechar aviso">×</button>
    </aside>
  );
}

export default function Achievements({ items }: { items: Achievement[] }) {
  const [filter, setFilter] = useState<"all" | "earned" | "next">("all");
  const earned = items.filter(item => item.unlockedAt !== null).length;
  const visible = items.filter(item => filter === "all" || (filter === "earned" ? item.unlockedAt !== null : item.unlockedAt === null));
  return (
    <section className="ev-achievements" aria-labelledby="ev-achievements-title">
      <header className="ev-achievements-hero">
        <div>
          <div className="ev-experience-eyebrow"><Sparkles size={15} /> SUA COLEÇÃO</div>
          <h1 id="ev-achievements-title">Medalhas</h1>
          <p>Cada hábito registrado contribui para sua coleção pessoal.</p>
          <div className="ev-achievement-progress" role="progressbar" aria-label="Medalhas conquistadas"
            aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={earned}>
            <span style={{ width: `${items.length ? earned / items.length * 100 : 0}%` }} />
          </div>
          <small>{earned} de {items.length} conquistadas</small>
        </div>
        <Emblem category="profile" unlocked />
      </header>
      <div className="ev-achievement-filters" aria-label="Filtrar medalhas">
        {([["all", "Todas"], ["earned", "Conquistadas"], ["next", "A conquistar"]] as const).map(([value, label]) => (
          <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>
      <div className="ev-medal-grid">
        {visible.map(item => {
          const unlocked = item.unlockedAt !== null;
          return (
            <article key={item.key} className={`ev-medal-card ${unlocked ? "is-earned" : ""}`}>
              <Emblem category={item.category} unlocked={unlocked} />
              <div className="ev-medal-status">{unlocked ? <><Medal size={14} /> Conquistada</> : <><LockKeyhole size={14} /> Em progresso</>}</div>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <div className="ev-medal-progress" aria-label={`${item.progress} de ${item.target}`}>
                <span style={{ width: `${item.progress / item.target * 100}%` }} />
              </div>
              <small>{unlocked ? new Date(item.unlockedAt!).toLocaleDateString("pt-BR") : `${item.progress} / ${item.target}`}</small>
            </article>
          );
        })}
      </div>
      {!visible.length && <p className="ev-experience-intro">Nenhuma medalha nesta seleção ainda.</p>}
    </section>
  );
}
