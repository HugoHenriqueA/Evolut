"use client";

import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import type { Id } from "@app-mobile/backend/convex/_generated/dataModel";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  Check,
  Clock3,
  Footprints,
  MapPin,
  Pause,
  Play,
  Route,
  ShieldCheck,
  Square,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import RouteMap from "./RouteMap";
import { authClient } from "@/lib/auth-client";
import { isNativeResult, nativePost } from "./native-movement";
import {
  acceptPoint,
  distanceBetween,
  formatDuration,
  localDay,
  StepDetector,
  type RoutePoint,
} from "./movement-math";
import "./movement.css";

type Overview = FunctionReturnType<typeof api.evolut.getMovementOverview>;
type SaveInput = FunctionArgs<typeof api.evolut.saveMovement>;
type Kind = "walk" | "run" | "steps";
type Status = "idle" | "recording" | "paused" | "review";
type Session = {
  id: string;
  kind: Kind;
  startedAt: number;
  elapsed: number;
  since: number;
  steps: number | null;
  distance: number;
  points: RoutePoint[];
  segment: number;
};
type MotionConstructor = typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> };
const kinds: Array<{ key: Kind; label: string; icon: LucideIcon }> = [
  { key: "walk", label: "Caminhada", icon: Footprints },
  { key: "run", label: "Corrida", icon: Activity },
  { key: "steps", label: "Só passos", icon: Route },
];
const kindLabel = { walk: "Caminhada", run: "Corrida", steps: "Passos", manual: "Passos manuais" };
const fmt = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const km = (n: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(n / 1000);
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function MovementScreen({
  day,
  onActiveChange,
}: {
  day: string;
  onActiveChange: (active: boolean) => void;
}) {
  const { data: session } = authClient.useSession();
  const overview = useQuery(api.evolut.getMovementOverview, { day });
  const save = useMutation(api.evolut.saveMovement);
  const remove = useMutation(api.evolut.deleteMovement);
  const clear = useMutation(api.evolut.deleteMovementHistory);
  const convex = useConvex();
  return (
    <MovementExperience
      overview={overview}
      onActiveChange={onActiveChange}
      nativeOwner={session?.user.id}
      onSave={async (input) => {
        await save(input);
      }}
      onDelete={async (id) => {
        await remove({ id });
      }}
      onClear={async () => {
        while (await clear({})) {
          /* Processa o próximo lote. */
        }
      }}
      onRoute={(id) => convex.query(api.evolut.getMovementRoute, { id })}
    />
  );
}

export function MovementExperience({
  overview,
  onSave,
  onDelete,
  onClear,
  onRoute,
  onActiveChange,
  nativeOwner,
}: {
  overview: Overview | undefined;
  onSave: (input: SaveInput) => Promise<void>;
  onDelete: (id: Id<"movementLogs">) => Promise<void>;
  onClear: () => Promise<void>;
  onRoute: (id: Id<"movementLogs">) => Promise<RoutePoint[] | null>;
  onActiveChange: (active: boolean) => void;
  nativeOwner?: string;
}) {
  const [kind, setKind] = useState<Kind>("walk");
  const [status, setStatus] = useState<Status>("idle");
  const [snapshot, setSnapshot] = useState<{
    steps: number | null;
    distance: number;
    seconds: number;
    points: RoutePoint[];
  }>({
    steps: null,
    distance: 0,
    seconds: 0,
    points: [],
  });
  const [message, setMessage] = useState("");
  const [nativeAvailable, setNativeAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveRoute, setSaveRoute] = useState(true);
  const [manual, setManual] = useState("");
  const [selectedRoute, setSelectedRoute] = useState<{
    title: string;
    points: RoutePoint[];
  } | null>(null);
  const session = useRef<Session | null>(null);
  const watch = useRef<number | null>(null);
  const motionListener = useRef<((event: DeviceMotionEvent) => void) | null>(null);
  const motionTimeout = useRef<number | null>(null);
  const statusRef = useRef<Status>("idle");
  const starting = useRef(false);
  const mounted = useRef(true);
  const nativeId = useRef<string | null>(null);

  useEffect(() => {
    const detect = () =>
      setNativeAvailable(Boolean(window.__EVOLUT_NATIVE__ && window.ReactNativeWebView));
    detect();
    window.addEventListener("evolut-native-bridge", detect);
    return () => window.removeEventListener("evolut-native-bridge", detect);
  }, []);

  useEffect(() => {
    if (!nativeOwner) return;
    const receive = (event: Event) => {
      const result: unknown = (event as CustomEvent).detail;
      if (!isNativeResult(result, nativeOwner) || statusRef.current !== "idle") return;
      nativeId.current = result.id;
      session.current = {
        id: result.id,
        kind: result.kind,
        startedAt: result.startedAt,
        elapsed: result.seconds * 1000,
        since: 0,
        steps: result.steps,
        distance: result.distance,
        points: result.points,
        segment: 0,
      };
      setKind(result.kind);
      setSaveRoute(true);
      setSnapshot({
        steps: result.steps,
        distance: result.distance,
        seconds: result.seconds,
        points: result.points,
      });
      statusRef.current = "review";
      setStatus("review");
      onActiveChange(true);
    };
    window.addEventListener("evolut-native-result", receive);
    const announce = () => {
      nativePost({ type: "ready", owner: nativeOwner });
    };
    window.addEventListener("evolut-native-bridge", announce);
    announce();
    return () => {
      window.removeEventListener("evolut-native-result", receive);
      window.removeEventListener("evolut-native-bridge", announce);
    };
  }, [nativeOwner, onActiveChange]);

  const stopSensors = useCallback(() => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    if (motionListener.current) window.removeEventListener("devicemotion", motionListener.current);
    motionListener.current = null;
    if (motionTimeout.current !== null) window.clearTimeout(motionTimeout.current);
    motionTimeout.current = null;
  }, []);
  const publishSnapshot = useCallback(() => {
    const s = session.current;
    if (!s) return;
    setSnapshot({
      steps: s.steps,
      distance: s.distance,
      points: [...s.points],
      seconds: Math.floor((s.elapsed + (s.since ? Date.now() - s.since : 0)) / 1000),
    });
  }, []);
  const pause = useCallback(() => {
    const s = session.current;
    if (s?.since) {
      s.elapsed += Date.now() - s.since;
      s.since = 0;
    }
    stopSensors();
    statusRef.current = "paused";
    setStatus("paused");
    publishSnapshot();
  }, [stopSensors, publishSnapshot]);

  useEffect(() => {
    mounted.current = true;
    const visibility = () => {
      if (document.hidden && statusRef.current === "recording") {
        pause();
        setMessage("Sessão pausada porque a página saiu de primeiro plano. Retome quando voltar.");
      }
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (statusRef.current !== "idle") {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("beforeunload", beforeUnload);
    const timer = window.setInterval(() => {
      if (statusRef.current === "recording") publishSnapshot();
    }, 1000);
    return () => {
      mounted.current = false;
      stopSensors();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("beforeunload", beforeUnload);
      onActiveChange(false);
    };
  }, [onActiveChange, pause, publishSnapshot, stopSensors]);

  function changeStatus(next: Status) {
    statusRef.current = next;
    setStatus(next);
    onActiveChange(next !== "idle");
  }
  async function start() {
    if (starting.current) return;
    if (nativeAvailable && !nativeOwner) {
      setMessage("Aguarde a confirmação da sua conta e tente novamente.");
      return;
    }
    if (!session.current && nativeOwner && nativePost({ type: "start", owner: nativeOwner, kind }))
      return;
    starting.current = true;
    setMessage("");
    const currentKind = session.current?.kind ?? kind;
    if (currentKind !== "steps" && !navigator.geolocation) {
      setMessage(
        "GPS indisponível neste navegador. Você pode usar Só passos ou registrar manualmente.",
      );
      starting.current = false;
      return;
    }
    let motionAllowed = typeof DeviceMotionEvent !== "undefined";
    if (motionAllowed) {
      try {
        const request = (DeviceMotionEvent as MotionConstructor).requestPermission;
        if (request) motionAllowed = (await request.call(DeviceMotionEvent)) === "granted";
      } catch {
        motionAllowed = false;
      }
    }
    if (!mounted.current) {
      starting.current = false;
      return;
    }
    if (currentKind === "steps" && !motionAllowed) {
      setMessage(
        "O sensor de movimento não está disponível ou foi bloqueado. Use o registro manual.",
      );
      starting.current = false;
      return;
    }
    let s = session.current;
    if (!s) {
      s = {
        id: newId(),
        kind: currentKind,
        startedAt: Date.now(),
        elapsed: 0,
        since: 0,
        steps: null,
        distance: 0,
        points: [],
        segment: 0,
      };
      session.current = s;
    } else if (s.points.length) s.segment += 1;
    s.since = Date.now();
    changeStatus("recording");
    const detector = new StepDetector();
    if (motionAllowed) {
      const listener = (event: DeviceMotionEvent) => {
        if (statusRef.current !== "recording") return;
        const a = event.accelerationIncludingGravity ?? event.acceleration;
        if (!a || a.x === null || a.y === null || a.z === null) return;
        const magnitude = Math.hypot(a.x, a.y, a.z);
        if (!Number.isFinite(magnitude)) return;
        if (motionTimeout.current !== null) window.clearTimeout(motionTimeout.current);
        motionTimeout.current = null;
        if (s!.steps === null) s!.steps = 0;
        if (detector.sample(magnitude, performance.now())) s!.steps += 1;
      };
      motionListener.current = listener;
      window.addEventListener("devicemotion", listener);
      motionTimeout.current = window.setTimeout(() => {
        setMessage("O navegador não enviou dados do sensor. Use o registro manual se necessário.");
        if (currentKind === "steps") pause();
      }, 5000);
    } else setMessage("GPS ativo. A contagem de passos está indisponível neste aparelho.");
    if (currentKind !== "steps") {
      watch.current = navigator.geolocation.watchPosition(
        (position) => {
          if (statusRef.current !== "recording") return;
          const p: RoutePoint = {
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            time: position.timestamp,
            segment: s!.segment,
          };
          const previous = s!.points.at(-1);
          if (p.time < s!.startedAt - 60000 || !acceptPoint(previous, p, position.coords.accuracy))
            return;
          if (previous && previous.segment === p.segment)
            s!.distance += distanceBetween(previous, p);
          s!.points.push(p);
          if (s!.points.length >= 1500) {
            pause();
            setMessage("Limite de pontos do percurso atingido. Finalize e salve esta sessão.");
          }
        },
        (error) => {
          if (error.code === 1) {
            pause();
            setMessage(
              "A localização foi bloqueada. Permita o GPS nas configurações do navegador e retome.",
            );
          } else setMessage("Sinal de GPS fraco. Aguarde em um local aberto.");
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
      );
    }
    starting.current = false;
    publishSnapshot();
  }
  function finish() {
    pause();
    changeStatus("review");
  }
  function reset() {
    if (nativeId.current && nativeOwner)
      nativePost({ type: "ack", owner: nativeOwner, id: nativeId.current });
    nativeId.current = null;
    stopSensors();
    session.current = null;
    changeStatus("idle");
    setSnapshot({ steps: null, distance: 0, seconds: 0, points: [] });
    setSaveRoute(true);
  }
  async function saveSession() {
    const s = session.current;
    if (!s || busy) return;
    if (s.steps === null && s.points.length < 2) {
      setMessage("Ainda não há dados suficientes para salvar.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await onSave({
        clientId: s.id,
        day: localDay(new Date(s.startedAt)),
        kind: s.kind,
        steps: s.steps,
        distanceMeters: Math.round(s.distance),
        durationSeconds: Math.floor(s.elapsed / 1000),
        startedAt: s.startedAt,
        points: saveRoute && s.distance > 0 && s.points.length > 1 ? s.points : [],
      });
      reset();
      setMessage("Atividade salva no seu histórico.");
    } catch {
      setMessage("Não foi possível salvar. Seus dados continuam nesta tela para tentar novamente.");
    } finally {
      setBusy(false);
    }
  }
  async function saveManual(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const steps = Number(manual);
    if (!manual || !Number.isInteger(steps) || steps < 0 || steps > 100000 || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const now = Date.now();
      await onSave({
        clientId: "manual:" + localDay(),
        day: localDay(),
        kind: "manual",
        steps,
        distanceMeters: 0,
        durationSeconds: 0,
        startedAt: now,
        points: [],
      });
      setManual("");
      setMessage("Total manual salvo para hoje.");
    } catch {
      setMessage("Não foi possível salvar o total manual.");
    } finally {
      setBusy(false);
    }
  }
  async function openRoute(id: Id<"movementLogs">, title: string) {
    try {
      const points = await onRoute(id);
      if (points?.length) setSelectedRoute({ title, points });
      else setMessage("Percurso indisponível.");
    } catch {
      setMessage("Não foi possível abrir o percurso.");
    }
  }
  async function deleteRow(id: Id<"movementLogs">) {
    if (!window.confirm("Excluir este registro? Esta ação não pode ser desfeita.")) return;
    try {
      await onDelete(id);
      setSelectedRoute(null);
      setMessage("Registro excluído.");
    } catch {
      setMessage("Não foi possível excluir o registro.");
    }
  }
  async function clearHistory() {
    if (
      busy ||
      !window.confirm(
        "Excluir todo o histórico de passos e percursos? Esta ação não pode ser desfeita.",
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      await onClear();
      setSelectedRoute(null);
      setMessage("Histórico de movimento excluído.");
    } catch {
      setMessage("A exclusão foi interrompida. Tente novamente para concluir.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ev-movement" aria-labelledby="movement-title">
      <header className="ev-movement-header">
        <div className="ev-experience-eyebrow">
          <Footprints size={16} /> MOVIMENTO
        </div>
        <h1 id="movement-title">Passos e percursos</h1>
        <p>Registre caminhadas, corridas e passos no seu ritmo.</p>
      </header>
      <div className="ev-movement-stats">
        <div>
          <span>
            <Footprints size={17} /> Passos hoje
          </span>
          <strong>{fmt(overview?.todaySteps ?? 0)}</strong>
          <small>{overview?.manualSteps != null ? "Total manual" : "Atividades registradas"}</small>
        </div>
        <div>
          <span>
            <MapPin size={17} /> Distância atual
          </span>
          <strong>
            {km(snapshot.distance)} <i>km</i>
          </strong>
          <small>Esta sessão</small>
        </div>
        <div>
          <span>
            <Clock3 size={17} /> Tempo ativo
          </span>
          <strong>{formatDuration(snapshot.seconds)}</strong>
          <small>Esta sessão</small>
        </div>
      </div>
      <div className="ev-movement-panel">
        <div className="ev-movement-panel-heading">
          <div>
            <small>SESSÃO</small>
            <h2>
              {status === "review"
                ? "Revisar atividade"
                : status === "paused"
                  ? "Sessão pausada"
                  : status === "recording"
                    ? "Atividade em andamento"
                    : "Iniciar atividade"}
            </h2>
          </div>
          {status === "recording" && (
            <span className="ev-live">
              <i /> Ao vivo
            </span>
          )}
        </div>
        {status === "idle" && (
          <div className="ev-kind-options">
            {kinds.map(({ key, label, icon: Icon }) => (
              <button
                type="button"
                key={key}
                aria-pressed={kind === key}
                onClick={() => setKind(key)}
              >
                <Icon size={19} /> {label}
              </button>
            ))}
          </div>
        )}
        <RouteMap key={session.current?.id ?? "empty"} points={snapshot.points} />
        <p className="ev-movement-note">
          <ShieldCheck size={17} />{" "}
          {nativeAvailable
            ? "No app, o GPS pode continuar com a tela bloqueada durante uma atividade autorizada."
            : "No navegador, GPS e passos pausam quando a página sai de primeiro plano."}{" "}
          Ao exibir o mapa, a área consultada é enviada ao OpenFreeMap.
        </p>
        {status === "review" && snapshot.points.length > 1 && (
          <label className="ev-save-route">
            <input
              type="checkbox"
              checked={saveRoute}
              onChange={(e) => setSaveRoute(e.target.checked)}
            />
            Salvar o percurso GPS na minha conta privada
          </label>
        )}
        <div className="ev-movement-actions">
          {status === "idle" && (
            <button className="ev-move-primary" type="button" onClick={() => void start()}>
              <Play size={17} /> Iniciar
            </button>
          )}
          {status === "recording" && (
            <button className="ev-move-primary" type="button" onClick={pause}>
              <Pause size={17} /> Pausar
            </button>
          )}
          {status === "paused" && (
            <button className="ev-move-primary" type="button" onClick={() => void start()}>
              <Play size={17} /> Retomar
            </button>
          )}
          {(status === "recording" || status === "paused") && (
            <button type="button" onClick={finish}>
              <Square size={16} /> Finalizar
            </button>
          )}
          {status === "review" && (
            <button
              className="ev-move-primary"
              type="button"
              disabled={busy}
              onClick={() => void saveSession()}
            >
              <Check size={17} /> Salvar atividade
            </button>
          )}
          {status !== "idle" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Descartar esta sessão?")) {
                  reset();
                  setMessage("Sessão descartada.");
                }
              }}
            >
              Descartar
            </button>
          )}
        </div>
        {snapshot.steps !== null && (
          <p className="ev-session-steps">
            Passos nesta sessão <strong>{fmt(snapshot.steps)}</strong>
          </p>
        )}
      </div>
      {message && (
        <p className="ev-movement-message" role="status">
          {message}
        </p>
      )}
      <div className="ev-movement-panel">
        <div className="ev-movement-panel-heading">
          <div>
            <small>REGISTRO</small>
            <h2>Informar passos de hoje</h2>
          </div>
        </div>
        <p className="ev-movement-note">
          O total manual substitui a soma de passos das sessões de hoje, evitando duplicidade.
        </p>
        <form className="ev-manual-form" onSubmit={saveManual}>
          <label>
            Total de passos
            <input
              type="number"
              inputMode="numeric"
              min="0"
              max="100000"
              step="1"
              required
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder={String(overview?.manualSteps ?? "Ex. 1500")}
            />
          </label>
          <button className="ev-move-primary" disabled={busy || !manual}>
            Salvar total
          </button>
        </form>
      </div>
      <div className="ev-movement-panel">
        <div className="ev-movement-panel-heading">
          <div>
            <small>HISTÓRICO</small>
            <h2>Atividades recentes</h2>
          </div>
        </div>
        {selectedRoute && (
          <div className="ev-route-detail">
            <strong>{selectedRoute.title}</strong>
            <RouteMap key={selectedRoute.title} points={selectedRoute.points} />
            <button type="button" onClick={() => setSelectedRoute(null)}>
              Fechar mapa
            </button>
          </div>
        )}
        {!overview ? (
          <p>Carregando histórico…</p>
        ) : !overview.recent.length ? (
          <p className="ev-movement-note">Suas atividades salvas aparecerão aqui.</p>
        ) : (
          <div className="ev-movement-history">
            {overview.recent.map((row) => (
              <div key={row.id}>
                <span>
                  <strong>{kindLabel[row.kind]}</strong>
                  <small>
                    {new Date(row.day + "T12:00:00").toLocaleDateString("pt-BR")} ·{" "}
                    {row.steps != null ? `${fmt(row.steps)} passos` : "GPS"}
                    {row.distanceMeters > 0 ? ` · ${km(row.distanceMeters)} km` : ""}
                  </small>
                </span>
                <div>
                  {row.hasRoute && (
                    <button
                      type="button"
                      onClick={() => void openRoute(row.id, kindLabel[row.kind])}
                    >
                      <MapPin size={16} /> Mapa
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Excluir ${kindLabel[row.kind]} de ${row.day}`}
                    onClick={() => void deleteRow(row.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {!!overview?.recent.length && (
          <button
            type="button"
            className="ev-clear-history"
            disabled={busy}
            onClick={() => void clearHistory()}
          >
            <Trash2 size={16} /> Excluir todo o histórico de movimento
          </button>
        )}
      </div>
    </section>
  );
}
