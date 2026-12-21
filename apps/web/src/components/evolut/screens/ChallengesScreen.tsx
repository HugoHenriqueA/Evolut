import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, Check, Dumbbell, Footprints, Share2, UsersRound } from "lucide-react";
import { useState } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import type { Id } from "@app-mobile/backend/convex/_generated/dataModel";

const challenges = {
  training: { name: "3 dias de treino", goal: 3, description: "Conclua um treino em três dias diferentes.", icon: Dumbbell },
  movement: { name: "4 dias em movimento", goal: 4, description: "Registre um treino, uma caminhada ou uma corrida em quatro dias diferentes.", icon: Footprints },
};
type Kind = keyof typeof challenges;
const dates = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });
const dateLabel = (day: string) => dates.format(new Date(day + "T12:00:00Z"));

export default function ChallengesScreen({ initialInvite, name, onInviteUsed }: {
  initialInvite: string;
  name: string;
  onInviteUsed: () => void;
}) {
  const board = useQuery(api.evolut.getChallenges);
  const [roomId, setRoomId] = useState<Id<"challengeRooms"> | null>(null);
  const [invite, setInvite] = useState(initialInvite);
  const [alias, setAlias] = useState(() => {
    const first = name.trim().split(/\s+/)[0];
    return /^[\p{L}\p{N}._-]{1,24}$/u.test(first) && /^[\p{L}\p{N}]/u.test(first) ? first : "";
  });
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const room = useQuery(api.evolut.getChallengeGroup, roomId ? { roomId } : "skip");
  const create = useMutation(api.evolut.createChallengeGroup);
  const join = useMutation(api.evolut.joinChallengeGroup);
  const leave = useMutation(api.evolut.leaveChallengeGroup);

  async function update(action: () => Promise<void>) {
    setPending(true);
    setNotice("");
    try {
      await action();
    } catch (error) {
      setNotice(error instanceof ConvexError && typeof error.data === "string" ? error.data : "Não foi possível concluir. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  async function shareInvite(code: string) {
    const link = new URL("/", window.location.origin);
    link.searchParams.set("desafio", code);
    const text = "Vem fazer o desafio da semana no Evolut Fit! Código: " + code;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Desafio do Evolut Fit", text, url: link.href });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text + "\n" + link.href);
      setNotice("Convite copiado.");
    } catch {
      setNotice("Copie o código acima e envie para quem você quer convidar.");
    }
  }

  if (!board) return <p role="status">Carregando desafios…</p>;

  return (
    <section className="ev-challenges" aria-labelledby="challenge-title">
      <header className="ev-heading">
        <div>
          <h1 id="challenge-title">Desafios da semana</h1>
          <p>{dateLabel(board.startDay)} a {dateLabel(board.endDay)} · horário de Brasília</p>
        </div>
      </header>

      {roomId ? (
        <section className="ev-card ev-challenge-group" aria-labelledby="challenge-group-title">
          <button type="button" className="ev-text-button" onClick={() => { setRoomId(null); setNotice(""); }}>
            <ArrowLeft size={16} aria-hidden="true" /> Todos os desafios
          </button>
          {room === undefined && <p role="status">Carregando grupo…</p>}
          {room === null && <p>Este grupo encerrou ou você saiu dele.</p>}
          {room && (
            <>
              <h2 id="challenge-group-title">{challenges[room.kind].name}</h2>
              <p>{room.members.filter((member) => member.days >= challenges[room.kind].goal).length} de {room.members.length} pessoas atingiram a meta.</p>
              <ul className="ev-challenge-members">
                {room.members.map((member) => (
                  <li key={member.id}>
                    <strong>{member.alias}{member.you ? " (você)" : ""}</strong>
                    <span>{member.days}/{challenges[room.kind].goal} dias
                      {member.days >= challenges[room.kind].goal && <Check size={16} aria-label="Meta atingida" />}
                    </span>
                  </li>
                ))}
              </ul>
              <label className="ev-field">
                <span>Código do convite</span>
                <input value={room.inviteCode} readOnly onFocus={(event) => event.target.select()} />
              </label>
              <div className="ev-challenge-actions">
                <button type="button" className="ev-button" onClick={() => void shareInvite(room.inviteCode)}><Share2 size={16} aria-hidden="true" /> Enviar convite</button>
                <button type="button" className="ev-button ev-button-secondary" disabled={pending} onClick={() => void update(async () => {
                  await leave({ roomId });
                  setRoomId(null);
                  setNotice("Você saiu do grupo.");
                })}>Sair do grupo</button>
              </div>
            </>
          )}
        </section>
      ) : (
        <>
          <p className="ev-subtle">Seus registros já contam para o desafio solo.</p>
          <div className="ev-challenge-grid">
            {(Object.keys(challenges) as Kind[]).map((kind) => {
              const { name: title, goal, description, icon: Icon } = challenges[kind];
              const days = kind === "training" ? board.trainingDays : board.activeDays;
              return (
                <article className="ev-card ev-challenge-tile" key={kind}>
                  <span className="ev-iconbox"><Icon size={18} aria-hidden="true" /></span>
                  <h2>{title}</h2>
                  <p>{description}</p>
                  <progress value={Math.min(days, goal)} max={goal} aria-label={title} />
                  <strong>{days >= goal ? "Meta atingida" : days + " de " + goal + " dias"}</strong>
                </article>
              );
            })}
          </div>
          <section className="ev-card ev-challenge-group">
            <h2>Com amigos</h2>
            <p>O grupo é por convite. Quem participa vê seu apelido e quantos dias você completou.</p>
            {board.groups.length > 0 && (
              <ol className="ev-challenge-groups">
                {board.groups.map((group, index) => (
                  <li key={group.id}><button type="button" className="ev-button ev-button-secondary" onClick={() => {
                    setRoomId(group.id);
                    setNotice("");
                  }}>{challenges[group.kind].name} · Grupo {index + 1} <UsersRound size={15} aria-hidden="true" /></button></li>
                ))}
              </ol>
            )}
            <label className="ev-field">
              <span>Seu apelido no grupo</span>
              <input value={alias} onChange={(event) => setAlias(event.target.value)} maxLength={24} autoComplete="off" />
            </label>
            <div className="ev-challenge-actions">
              {(Object.keys(challenges) as Kind[]).map((kind) => (
                <button type="button" key={kind} className="ev-button ev-button-secondary" disabled={pending || !alias.trim()}
                  onClick={() => void update(async () => {
                    const bytes = crypto.getRandomValues(new Uint8Array(12));
                    const inviteCode = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
                    setRoomId(await create({ kind, alias, inviteCode }));
                  })}>Convidar · {kind === "training" ? "Treino" : "Movimento"}</button>
              ))}
            </div>
            <form className="ev-challenge-join" onSubmit={(event) => {
              event.preventDefault();
              void update(async () => {
                const raw = invite.trim();
                const code = raw.includes("://") ? new URL(raw).searchParams.get("desafio") ?? "" : raw;
                setRoomId(await join({ alias, inviteCode: code.toLowerCase() }));
                setInvite("");
                onInviteUsed();
              });
            }}>
              <label className="ev-field">
                <span>Recebeu um convite?</span>
                <input value={invite} onChange={(event) => setInvite(event.target.value)} placeholder="Cole o código ou o link" maxLength={240} autoComplete="off" spellCheck={false} />
              </label>
              <button className="ev-button" disabled={pending || !invite.trim() || !alias.trim()}>Entrar no grupo</button>
            </form>
          </section>
        </>
      )}
      {notice && <p role="status" className="ev-challenge-notice">{notice}</p>}
    </section>
  );
}
