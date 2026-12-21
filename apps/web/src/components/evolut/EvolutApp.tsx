"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
  Activity,
  ChevronDown,
  Droplets,
  Dumbbell,
  Home,
  Plus,
  Settings2,
  TrendingUp,
  Trophy,
  Utensils,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CloseButton } from "@/components/window-navigation";
import { LoadingScreen } from "@/components/auth-interlude";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { exercises } from "./data";
import { localDay } from "./movement-math";
import { readWorkoutDraft, restoreWorkoutExercises, storeWorkoutDraft, type SetEntry, type SessionExercise, type WorkoutDraft } from "./workout-draft";
import { getWorkoutProfile, getWorkoutSuggestion, type WorkoutSuggestion } from "./intake-plan";
import LocaleNumberInput from "./LocaleNumberInput";
import { ExerciseTechnique } from "./ExerciseDemonstration";
import { HomeScreen } from "./screens/HomeScreen";
import WorkoutsScreen from "./screens/WorkoutsScreen";
import WorkoutPreview from "./screens/WorkoutPreview";
import NutritionScreen from "./screens/NutritionScreen";
import MealIdeas from "./screens/MealIdeas";
import EvolutionScreen from "./screens/EvolutionScreen";
import { MoreScreen } from "./screens/MoreScreen";
import MemberIdentity from "./MemberIdentity";
import MovementScreen from "./MovementScreen";
import { HomeActivityWeek } from "./ActivityWeek";
import ChallengesScreen from "./screens/ChallengesScreen";
import WorkoutComplete, { type WorkoutCompletion } from "./WorkoutComplete";
import Achievements, { AchievementCelebration, AchievementSpotlight, earnedMedals, medalKey, type EarnedMedal } from "./Achievements";

import Notifications from "./screens/Notifications";
import NutritionIntakeQuestionnaire, {
  emptyDiarySetup,
  emptyIntakeResponses,
} from "./screens/NutritionIntakeQuestionnaire";
import "./evolut-theme.css";

type Screen = "home" | "workouts" | "nutrition" | "evolution" | "more" | "achievements" | "identity" | "movement" | "challenges";
type WorkoutHistory = FunctionReturnType<typeof api.evolut.getDashboard>["workouts"];
const workoutNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export const challengeInviteStorageKey = "evolut_pending_challenge";

export function challengeInviteFromUrl() {
  const code = new URL(window.location.href).searchParams.get("desafio")?.toLowerCase();
  return code && /^[a-f0-9]{24}$/.test(code) ? code : "";
}

export default function EvolutApp({ accountId }: { accountId: string }) {
  const [day, setDay] = useState(() => localDay());
  const month = day.slice(0, 7);
  const data = useQuery(api.evolut.getDashboard, { day, month });
  const intake = useQuery(api.evolut.getIntake);
  const identity = useQuery(api.evolut.getMemberIdentity);
  const achievements = useQuery(api.evolut.getMedalCollections);
  const seenAchievements = useRef<Set<string> | null>(null);
  const [celebration, setCelebration] = useState<EarnedMedal | null>(null);
  const saveIntake = useMutation(api.evolut.saveIntake);
  const [showIntake, setShowIntake] = useState(false);
  const updateProfile = useMutation(api.evolut.updateProfile);
  const updateGoals = useMutation(api.evolut.updateGoals);
  const addHydration = useMutation(api.evolut.addHydration);
  const undoHydration = useMutation(api.evolut.undoHydration);
  const addMeal = useMutation(api.evolut.addMeal);
  const repeatMeal = useMutation(api.evolut.repeatMeal);
  const deleteMeal = useMutation(api.evolut.deleteMeal);
  const saveWorkout = useMutation(api.evolut.saveWorkout);
  const addWeight = useMutation(api.evolut.addWeight);
  const saveFood = useMutation(api.evolut.saveFood);
  const [navigation, setNavigation] = useState<{ screen: Screen; history: Screen[] }>({
    screen: "home", history: [],
  });
  const [movementActive, setMovementActive] = useState(false);
  const { screen, history } = navigation;
  const [challengeInvite, setChallengeInvite] = useState("");
  useEffect(() => {
    let code = challengeInviteFromUrl();
    try {
      code ||= window.sessionStorage.getItem(challengeInviteStorageKey) || "";
      window.sessionStorage.removeItem(challengeInviteStorageKey);
    } catch {
      // The invite in the URL is still available when session storage is blocked.
    }
    if (/^[a-f0-9]{24}$/.test(code)) {
      setChallengeInvite(code);
      setNavigation({ screen: "challenges", history: ["home"] });
    }
  }, []);
  const setScreen = (next: Screen) => {
    if (movementActive && next !== "movement" && !window.confirm("Sair desta tela e descartar a sessão em andamento?")) return;
    if (next !== "movement") setMovementActive(false);
    if (next !== "nutrition") setShowIntake(false);
    setNavigation((current) => current.screen === next ? current : {
      screen: next, history: next === "home" ? [] : [...current.history, current.screen].slice(-20),
    });
  };
  const goBack = () => {
    if (movementActive && !window.confirm("Sair desta tela e descartar a sessão em andamento?")) return;
    if (movementActive) setMovementActive(false);
    if (showIntake) {
      setShowIntake(false);
      if (history.at(-1) !== "more" && history.at(-1) !== "workouts") return;
    }
    setNavigation((current) => ({
      screen: current.history.at(-1) ?? "home",
      history: current.history.slice(0, -1),
    }));
  };
  const closeIntake = () => {
    if (history.at(-1) === "workouts") goBack();
    else setShowIntake(false);
  };
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const [notice, setNotice] = useState("");
  const [workoutPreview, setWorkoutPreview] = useState<WorkoutSuggestion | null>(null);
  const [workoutDraft, setWorkoutDraft] = useState<WorkoutDraft | null>(null);
  const draftRef = useRef<WorkoutDraft | null>(null);
  const resumedAt = useRef<number | null>(null);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [completedWorkout, setCompletedWorkout] = useState<WorkoutCompletion | null>(null);
  const workoutOpen = Boolean(workoutPreview || sessionOpen);
  useEffect(() => {
    if (!workoutOpen) return;
    const top = window.scrollY;
    const page = document.body;
    const saved = { position: page.style.position, top: page.style.top, width: page.style.width, overflow: document.documentElement.style.overflow };
    document.documentElement.style.overflow = "hidden";
    Object.assign(page.style, { position: "fixed", top: "-" + top + "px", width: "100%" });
    return () => {
      Object.assign(page.style, { position: saved.position, top: saved.top, width: saved.width });
      document.documentElement.style.overflow = saved.overflow;
      window.scrollTo({ top, behavior: "instant" });
    };
  }, [workoutOpen]);
  const [seconds, setSeconds] = useState(0);
  const [rest, setRest] = useState(0);

  useEffect(() => {
    function restore() {
      if (resumedAt.current !== null) return;
      draftRef.current = readWorkoutDraft(accountId);
      setWorkoutDraft(draftRef.current);
    }
    restore();
    window.addEventListener("storage", restore);
    return () => window.removeEventListener("storage", restore);
  }, [accountId]);

  useEffect(() => {
    if (!workoutDraft || !data?.workouts.some((item) => item.completed &&
      (item.id === workoutDraft.sessionId || (item.startedAt === workoutDraft.startedAt && item.day === workoutDraft.day)))) return;
    resumedAt.current = null;
    draftRef.current = null;
    setWorkoutDraft(null);
    setSessionOpen(false);
    storeWorkoutDraft(accountId, null);
  }, [accountId, data?.workouts, workoutDraft]);

  useEffect(() => {
    if (!achievements) return;
    const earned = earnedMedals(achievements);
    if (seenAchievements.current) {
      const next = earned.find(item => !seenAchievements.current!.has(medalKey(item)));
      if (next) setCelebration(next);
    }
    seenAchievements.current = new Set(earned.map(medalKey));
  }, [achievements]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [screen, showIntake]);

  useEffect(() => {
    if (!sessionOpen) return;
    function checkpoint() {
      const draft = draftRef.current;
      if (draft && resumedAt.current !== null) {
        storeWorkoutDraft(accountId, { ...draft, elapsedMs: draft.elapsedMs + Math.max(0, Date.now() - resumedAt.current) });
      }
    }
    const clock = window.setInterval(() => {
      const draft = draftRef.current;
      if (draft && resumedAt.current !== null) {
        setSeconds(Math.floor((draft.elapsedMs + Math.max(0, Date.now() - resumedAt.current)) / 1000));
      }
    }, 1000);
    const autosave = window.setInterval(checkpoint, 5000);
    function onVisibilityChange() {
      const draft = draftRef.current;
      if (!draft) return;
      const start = resumedAt.current;
      if (document.hidden && start !== null) {
        const paused = { ...draft, elapsedMs: draft.elapsedMs + Math.max(0, Date.now() - start) };
        resumedAt.current = null;
        draftRef.current = paused;
        storeWorkoutDraft(accountId, paused);
      } else if (!document.hidden && start === null) {
        resumedAt.current = Date.now();
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", checkpoint);
    return () => {
      window.clearInterval(clock);
      window.clearInterval(autosave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", checkpoint);
    };
  }, [accountId, sessionOpen]);
  useEffect(() => {
    if (rest <= 0) return;
    const timer = window.setTimeout(() => setRest((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [rest]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const refreshDay = () => setDay(localDay());
    const interval = window.setInterval(refreshDay, 15_000);
    window.addEventListener("focus", refreshDay);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshDay);
    };
  }, []);

  const profile = data?.profile;
  const workoutProfile = getWorkoutProfile(intake);
  const nextWorkout = intake === undefined ? undefined
    : getWorkoutSuggestion(workoutProfile, workoutProfile.location, day);
  const hasFoodRestriction = [...(intake?.allergies ?? []), ...(intake?.restrictions ?? [])].some(
    (choice) => choice !== "Nenhuma" && choice !== "Prefiro não informar",
  );
  const mutate = async (action: () => Promise<unknown>, success?: string) => {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    try {
      await action();
      if (success) setNotice(success);
      return true;
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Não foi possível salvar. Tente novamente.",
      );
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  const beginWorkout = (plan: WorkoutSuggestion) => {
    const selected = plan.exerciseIds.flatMap((id) => exercises.find((exercise) => exercise.id === id) ?? []);
    if (!selected.length) return;
    setWorkoutPreview(null);
    if (draftRef.current) {
      setNotice("Continue ou descarte o treino em andamento antes de começar outro.");
      return;
    }
    openSession({
      name: plan.name,
      day,
      startedAt: Date.now(),
      elapsedMs: 0,
      exercises: selected.map((item) => ({
        exercise: item,
        sets: Array.from({ length: item.kind === "cardio" ? 1 : plan.strengthSets }, () => ({
          repetitions: item.kind === "cardio" ? plan.cardioMinutes : plan.strengthRepetitions,
          weightKg: 0,
          completed: false,
        })),
      })),
    });
  };
  function persistDraft(draft: WorkoutDraft | null) {
    draftRef.current = draft;
    setWorkoutDraft(draft);
    return storeWorkoutDraft(accountId, draft);
  }
  function openSession(draft: WorkoutDraft) {
    if (!persistDraft(draft)) setNotice("O aparelho não conseguiu guardar o treino para retomar depois.");
    resumedAt.current = Date.now();
    setSeconds(Math.floor(draft.elapsedMs / 1000));
    setRest(0);
    setSessionOpen(true);
  }
  const resumeHistory = (workout: WorkoutHistory[number]) => {
    if (draftRef.current || workout.completed) return;
    const restored = restoreWorkoutExercises(workout.exercises);
    if (!restored.length) return;
    openSession({
      name: workout.name,
      day: workout.day,
      startedAt: workout.startedAt,
      sessionId: workout.id,
      elapsedMs: Math.max(0, workout.durationSeconds ?? 0) * 1000,
      exercises: restored,
    });
  };
  function updateWorkout(patch: Partial<Pick<WorkoutDraft, "name" | "exercises">>) {
    const draft = draftRef.current;
    const start = resumedAt.current;
    if (!draft || start === null || writing.current) return;
    const now = Date.now();
    resumedAt.current = now;
    persistDraft({ ...draft, ...patch, elapsedMs: draft.elapsedMs + Math.max(0, now - start) });
  }
  function pauseWorkout() {
    if (writing.current) return;
    updateWorkout({});
    resumedAt.current = null;
    setRest(0);
    setSessionOpen(false);
  }
  function discardWorkout() {
    if (!window.confirm("Descartar o treino em andamento e apagar o progresso guardado neste aparelho?")) return;
    persistDraft(null);
  }
  const finishWorkout = async () => {
    const draft = draftRef.current;
    if (!draft || resumedAt.current === null) return;
    const endedAt = Date.now();
    const durationSeconds = Math.floor((draft.elapsedMs + Math.max(0, endedAt - resumedAt.current)) / 1000);
    const exercises = draft.exercises.filter(({ sets }) => sets.some((set) => set.completed));
    const sets = exercises.reduce((count, item) => count + item.sets.filter((set) => set.completed).length, 0);
    await mutate(async () => {
      await saveWorkout({
        ...(draft.sessionId ? { sessionId: draft.sessionId } : {}),
        name: draft.name.trim() || "Treino",
        day: draft.day,
        startedAt: draft.startedAt,
        endedAt,
        durationSeconds,
        completed: true,
        exercises: draft.exercises.map(({ exercise, sets }) => ({
          exerciseId: exercise.id,
          name: exercise.name,
          sets,
        })),
      });
      resumedAt.current = null;
      setSessionOpen(false);
      persistDraft(null);
      setScreen("workouts");
      setCompletedWorkout({ durationSeconds, exercises: exercises.length, sets });
    });
  };

  if (data === undefined)
    return <LoadingScreen label="Preparando seu diário…" />;

  const resumeCard = workoutDraft && (
    <section className="ev-card ev-workout-resume" aria-label="Treino em andamento">
      <div>
        <span className="ev-eyebrow">TREINO EM ANDAMENTO</span>
        <h2>{workoutDraft.name.trim() || "Seu treino"}</h2>
        <p>{workoutDraft.exercises.reduce((count, item) => count + item.sets.filter((set) => set.completed).length, 0)} de {workoutDraft.exercises.reduce((count, item) => count + item.sets.length, 0)} séries concluídas</p>
      </div>
      <div className="ev-workout-resume-actions">
        <button type="button" className="ev-button" onClick={() => openSession(workoutDraft)}>Continuar treino</button>
        <button type="button" className="ev-button ev-button-secondary" onClick={discardWorkout}>Descartar</button>
      </div>
    </section>
  );

  const nav: { key: Screen; label: string; icon: typeof Home }[] = [
    { key: "home", label: "Início", icon: Home },
    { key: "workouts", label: "Treinos", icon: Dumbbell },
    { key: "nutrition", label: "Nutrição", icon: Utensils },
    { key: "evolution", label: "Evolução", icon: TrendingUp },
    { key: "more", label: "Mais", icon: Settings2 },
  ];

  return (
    <div className="ev-app">
      <style>{styles}</style>
      <aside className="ev-sidebar">
        <div className="ev-brand">
          <span className="ev-mark" />
          <span>EVOLUT FIT</span>
        </div>
        <div className="ev-side-label">MENU</div>
        <nav>
          {nav.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setScreen(key)}
              className={screen === key ? "ev-nav active" : "ev-nav"}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>
        <div className="ev-side-user">
          <span className="ev-avatar">{(profile?.name || "E").slice(0, 1).toUpperCase()}</span>
          <span>
            <b>{profile?.name || "Seu perfil"}</b>
            <small>Seu espaço de saúde</small>
          </span>
        </div>
      </aside>
      <main className="ev-main">
        <header className="ev-topbar">
          <div className="ev-brand ev-mobile-brand" role="img" aria-label="Evolut Fit">
            <span className="ev-mark" />
            <span>Evo</span>
          </div>
          {screen !== "home" && (history.length > 0 || showIntake) && (
            <CloseButton className="ev-back" onClick={goBack} label="Voltar à tela anterior" />
          )}
          <Notifications />
        </header>
        <div className="ev-content">
          {screen === "home" && (
            <HomeScreen
              data={data}
              day={day}
              busy={busy}
              focus={intake?.focus}
              onNavigate={setScreen}
              onWater={(amountMl) =>
                mutate(() => addHydration({ amountMl, day }), `+${amountMl} ml de água`)
              }
              onUndo={() => void mutate(() => undoHydration({ day }), "Último registro removido.")}
              onStart={() => setScreen("workouts")}
              onMovement={() => setScreen("movement")}
              nextWorkout={nextWorkout}
              resumeWorkout={resumeCard}
              routineFooter={achievements && <AchievementSpotlight items={achievements} onOpen={() => setScreen("achievements")} />}
            >
              <HomeActivityWeek day={day} onDetails={() => setScreen("evolution")} />
              <button type="button" className="ev-button ev-home-challenges" onClick={() => setScreen("challenges")}>
                <span><Trophy size={18} aria-hidden="true" /> Desafios da semana</span><span aria-hidden="true">→</span>
              </button>
            </HomeScreen>
          )}
          {screen === "achievements" && (achievements ? <Achievements items={achievements} /> : <p role="status">Carregando medalhas…</p>)}
          {screen === "challenges" && <ChallengesScreen initialInvite={challengeInvite} name={data.profile.name} onInviteUsed={() => {
            setChallengeInvite("");
            const url = new URL(window.location.href);
            url.searchParams.delete("desafio");
            window.history.replaceState(window.history.state, "", url);
          }} />}
          {screen === "movement" && <MovementScreen day={day} onActiveChange={setMovementActive} />}
          {screen === "identity" && (identity ? <MemberIdentity key={identity.fullName + identity.gender}
            initial={identity} onDone={goBack} /> : <p role="status">Carregando perfil…</p>)}
          {screen === "workouts" && <>{resumeCard}{intake === undefined ? <p role="status">Carregando suas preferências…</p> : (
            <WorkoutsScreen
              day={day}
              workoutsThisMonth={data.workoutsThisMonth}
              monthlyGoal={data.profile.goals.workoutsPerMonth}
              recentWorkouts={data.workouts}
              preferences={workoutProfile}
              onPreview={setWorkoutPreview}
              onResume={workoutDraft ? undefined : resumeHistory}
              onPreferences={() => {
                setScreen("nutrition");
                setShowIntake(true);
              }}
            />
          )}</>}
          {screen === "nutrition" && (
            <>
              {showIntake ? (
                <NutritionIntakeQuestionnaire
                  initialResponses={intake ?? undefined}
                  busy={busy}
                  onSave={async (answers) => {
                    if (await mutate(() => saveIntake({ answers }), "Preferências salvas."))
                      closeIntake();
                  }}
                  onSkip={closeIntake}
                  onClear={
                    intake
                      ? async () => {
                          if (
                            await mutate(
                              () =>
                                saveIntake({
                                  answers: { ...emptyIntakeResponses, setup: emptyDiarySetup },
                                }),
                              "Respostas removidas.",
                            )
                          )
                            setShowIntake(false);
                        }
                      : undefined
                  }
                />
              ) : (
                <section className="ev-intake-entry">
                  <div>
                    <strong>Suas preferências</strong>
                    <p>Ajuste suas preferências de alimentação, rotina e acessibilidade.</p>
                  </div>
                  <button
                    className="ev-button ev-button-secondary"
                    disabled={intake === undefined}
                    onClick={() => setShowIntake(true)}
                  >
                    {intake?.setup?.status === "complete"
                      ? "Revisar respostas"
                      : "Abrir questionário"}
                  </button>
                </section>
              )}
              {hasFoodRestriction && !showIntake && (
                <details className="ev-food-care">
                  <summary>Cuidados alimentares</summary>
                  <p>Seu perfil inclui cuidados com alimentos. Confira os ingredientes e rótulos ao escolher refeições.</p>
                  <button className="ev-button ev-button-secondary" onClick={() => setShowIntake(true)}>
                    Revisar preferências
                  </button>
                </details>
              )}
              {intake && !showIntake && <MealIdeas intake={intake} day={day} />}
              <NutritionScreen
                day={day}
                meals={data.meals}
                foodCatalog={data.foodCatalog}
                calorieGoal={data.profile.goals.calories}
                proteinGoal={data.profile.goals.proteinGrams}
                busy={busy}
                onAddMeal={(meal) => mutate(() => addMeal(meal), "Refeição adicionada.")}
                onRepeatMeal={(mealId) => mutate(() => repeatMeal({ mealId, day }), "Refeição repetida no diário de hoje.")}
                onDeleteMeal={(mealId) =>
                  void mutate(() => deleteMeal({ mealId }), "Refeição removida.")
                }
                onSaveFood={(food) =>
                  void mutate(() => saveFood(food), "Alimento salvo no seu catálogo.")
                }
              />
            </>
          )}
          {screen === "evolution" && (
            <EvolutionScreen
              profile={data.profile}
              weightLogs={data.weightLogs}
              day={day}
              achievements={achievements ?? []}
              busy={busy}
              onSave={(weightKg) =>
                void mutate(() => addWeight({ weightKg, day }), "Peso registrado.")
              }
            />
          )}
          {screen === "more" && (
            <MoreScreen
              profile={data.profile}
              recentWorkouts={data.workouts}
              onResumeWorkout={workoutDraft ? undefined : resumeHistory}
              onEvolution={() => setScreen("evolution")}
              busy={busy}
              onAchievements={() => setScreen("achievements")}
              onMovement={() => setScreen("movement")}
              onIdentity={() => setScreen("identity")}
              onPreferences={() => {
                setShowIntake(true);
                setScreen("nutrition");
              }}
              onProfile={(patch) => void mutate(() => updateProfile(patch), "Perfil atualizado.")}
              onGoals={(next) =>
                void mutate(() => updateGoals({ goals: next }), "Metas atualizadas.")
              }
            />
          )}
        </div>
      </main>
      <nav className="ev-bottom-nav">
        {nav.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setScreen(key)}
            className={screen === key ? "active" : ""}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {workoutPreview && (
        <WorkoutPreview
          plan={workoutPreview}
          onClose={() => setWorkoutPreview(null)}
          onStart={() => beginWorkout(workoutPreview)}
        />
      )}
      {sessionOpen && workoutDraft && (
        <SessionDialog
          name={workoutDraft.name}
          setName={(name) => updateWorkout({ name })}
          exercises={workoutDraft.exercises}
          history={data.workouts}
          startedAt={workoutDraft.startedAt}
          seconds={seconds}
          rest={rest}
          setRest={setRest}
          onClose={pauseWorkout}
          onChange={(exercises) => updateWorkout({ exercises })}
          busy={busy}
          onFinish={() => void finishWorkout()}
        />
      )}
      {notice && (
        <div className="ev-toast" role="status">
          {notice}
        </div>
      )}
      {completedWorkout && <WorkoutComplete result={completedWorkout} onClose={() => setCompletedWorkout(null)} />}
      {celebration && !completedWorkout && <AchievementCelebration item={celebration} onClose={() => setCelebration(null)}
        onOpen={() => { setCelebration(null); setScreen("achievements"); }} />}
    </div>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`ev-card ${className}`}>{children}</section>;
}
function Meter({
  value,
  target,
  color = "lime",
}: {
  value: number;
  target: number;
  color?: string;
}) {
  return (
    <div className="ev-meter">
      <span
        className={color}
        style={{ width: `${target > 0 ? Math.min(100, (value / target) * 100) : 0}%` }}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="ev-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function SessionDialog({
  name,
  setName,
  exercises: session,
  history,
  startedAt,
  seconds,
  rest,
  setRest,
  onClose,
  onChange,
  onFinish,
  busy,
}: {
  name: string;
  setName: (name: string) => void;
  exercises: SessionExercise[];
  history: WorkoutHistory;
  startedAt: number;
  seconds: number;
  rest: number;
  setRest: (seconds: number) => void;
  onClose: () => void;
  onChange: (session: SessionExercise[]) => void;
  onFinish: () => void;
  busy: boolean;
}) {
  const [openGuide, setOpenGuide] = useState<string | null>(
    session.length === 1 ? session[0].exercise.id : null,
  );
  const [nextExercise] = useState(() => session.find((item) => item.sets.some((set) => !set.completed))?.exercise.id);
  const exerciseToResume = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    exerciseToResume.current?.scrollIntoView({ block: "nearest" });
  }, []);
  const rowId = useId();
  const previousByExercise = useMemo(() => {
    const values = new Map<string, { day: string; sets: (SetEntry | undefined)[] }>();
    const latestFirst = [...history].sort((a, b) =>
      (b.endedAt ?? b.startedAt) - (a.endedAt ?? a.startedAt) || b.startedAt - a.startedAt,
    );
    for (const workout of latestFirst) {
      if (workout.startedAt === startedAt) continue;
      for (const exercise of workout.exercises) {
        if (values.has(exercise.exerciseId)) continue;
        const sets = exercise.sets.map((set) => set.completed && set.repetitions > 0 ? set : undefined);
        if (sets.some(Boolean)) values.set(exercise.exerciseId, { day: workout.day, sets });
      }
    }
    return values;
  }, [history, startedAt]);
  const canUsePreviousSet = (set: SetEntry) => !set.completed && set.weightKg === 0;
  const completed = session.reduce(
    (sum, item) => sum + item.sets.filter((set) => set.completed).length,
    0,
  );
  const count = session.reduce((sum, item) => sum + item.sets.length, 0);
  const time = `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  const updateSet = (exerciseIndex: number, setIndex: number, patch: Partial<SetEntry>) =>
    onChange(
      session.map((item, index) =>
        index !== exerciseIndex
          ? item
          : {
              ...item,
              sets: item.sets.map((set, row) => (row === setIndex ? { ...set, ...patch } : set)),
            },
      ),
    );
  const addSet = (index: number) =>
    onChange(
      session.map((item, i) =>
        i !== index
          ? item
          : {
              ...item,
              sets: [
                ...item.sets,
                { repetitions: item.exercise.minRepetitions, weightKg: 0, completed: false },
              ],
            },
      ),
    );
  return (
    <div className="ev-modal-backdrop">
      <section
        className="ev-session-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-title"
      >
        <header className="ev-session-header">
          <div>
            <div className="ev-eyebrow">SESSÃO EM ANDAMENTO</div>
            <h2 id="session-title">{name.trim() || "Seu treino"}</h2>
          </div>
          <span className="ev-session-time">
            <Activity size={15} />
            {time}
          </span>
          <CloseButton label="Pausar treino" onClick={onClose} disabled={busy} />
        </header>
        <div className="ev-session-body">
          <Field label="Nome do treino">
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="ev-session-progress">
            <span>
              {completed} de {count} séries concluídas
            </span>
            <Meter value={completed} target={count} />
          </div>
          {session.map((item, exerciseIndex) => {
            const previousWorkout = previousByExercise.get(item.exercise.id);
            const previousSets = previousWorkout?.sets ?? [];
            return (
            <Card className="ev-session-exercise" key={item.exercise.id}>
              <details
                ref={item.exercise.id === nextExercise && exerciseIndex > 0 ? exerciseToResume : undefined}
                className="ev-session-exercise-details"
                name="session-exercises"
                open={session.length === 1 || item.exercise.id === nextExercise ? true : undefined}
                onToggle={(event) => {
                  if (!event.currentTarget.open) setOpenGuide((current) => current === item.exercise.id ? null : current);
                }}
              >
              <summary className="ev-row-title">
                <div>
                  <strong>{item.exercise.name}</strong>
                  <small>
                    {item.exercise.kind === "cardio" ? "Cardio · duração em minutos" : `${item.exercise.muscleGroup} · descanso ${item.exercise.restSeconds}s`}
                  </small>
                </div>
                <span className="ev-count-pill">{item.exercise.kind === "cardio" ? "Cardio" : `${item.sets.length} séries`}</span>
                <ChevronDown size={18} className="ev-exercise-chevron" aria-hidden="true" />
              </summary>
              {previousWorkout && (
                <div className="ev-previous-workout">
                  <div>
                    <strong>Última sessão</strong>
                    <time dateTime={previousWorkout.day}>
                      {new Date(previousWorkout.day + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}
                    </time>
                  </div>
                  <button type="button" className="ev-button ev-button-secondary"
                    disabled={!item.sets.some((set, index) => canUsePreviousSet(set) && previousSets[index])}
                    onClick={() => onChange(session.map((row, index) => index === exerciseIndex ? {
                      ...row,
                      sets: row.sets.map((set, position) => {
                        const previous = previousSets[position];
                        return canUsePreviousSet(set) && previous ? {
                          ...set,
                          repetitions: previous.repetitions,
                          weightKg: previous.weightKg,
                        } : set;
                      }),
                    } : row))}
                  >
                    Usar esses valores
                  </button>
                </div>
              )}
              <details
                className="ev-exercise-instructions"
                open={openGuide === item.exercise.id}
                onToggle={(event) => {
                  if (event.currentTarget.open) setOpenGuide(item.exercise.id);
                  else setOpenGuide((current) => current === item.exercise.id ? null : current);
                }}
              >
                <summary>Como fazer <ChevronDown size={15} aria-hidden="true" /></summary>
                {openGuide === item.exercise.id && <ExerciseTechnique exercise={item.exercise} />}
              </details>
              <div className="ev-set-header">
                <span>{item.exercise.kind === "cardio" ? "ATIV." : "SÉRIE"}</span>
                <span>{item.exercise.kind === "cardio" ? "TEMPO" : "CARGA (KG)"}</span>
                <span>{item.exercise.kind === "cardio" ? "MINUTOS" : "REPS"}</span>
                <span>FEITO</span>
              </div>
              {item.sets.map((set, setIndex) => {
                const previous = previousSets[setIndex];
                const previousId = previous ? `${rowId}-${exerciseIndex}-${setIndex}` : undefined;
                return (
                  <div className={set.completed ? "ev-set-row done" : "ev-set-row"} key={setIndex}>
                    <b>{setIndex + 1}</b>
                    {item.exercise.kind === "cardio" ? <span>—</span> : <LocaleNumberInput
                      aria-label="Carga em kg"
                      aria-describedby={previousId}
                      min={0}
                      decimals={2}
                      max={10000}
                      placeholder="kg"
                      value={set.weightKg || ""}
                      onValueChange={(value) =>
                        updateSet(exerciseIndex, setIndex, { weightKg: Number(value) || 0 })
                      }
                    />}
                    <LocaleNumberInput
                      aria-label={item.exercise.kind === "cardio" ? "Duração em minutos" : "Repetições"}
                      aria-describedby={previousId}
                      min={1}
                      max={1000}
                      decimals={item.exercise.kind === "cardio" ? 1 : 0}
                      placeholder={item.exercise.kind === "cardio" ? "min" : "Reps"}
                      value={set.repetitions || ""}
                      onValueChange={(value) =>
                        updateSet(exerciseIndex, setIndex, { repetitions: Number(value) || 0 })
                      }
                    />
                    <input
                      aria-label="Série concluída"
                      type="checkbox"
                      checked={set.completed}
                      onChange={(e) => {
                        updateSet(exerciseIndex, setIndex, { completed: e.target.checked });
                        if (e.target.checked && item.exercise.restSeconds > 0) setRest(item.exercise.restSeconds);
                      }}
                    />
                    {previous && (
                      <small id={previousId} className="ev-set-previous">
                        <span>Última vez:</span>{" "}
                        {item.exercise.kind === "cardio"
                          ? workoutNumber.format(previous.repetitions) + " min"
                          : (previous.weightKg > 0 ? workoutNumber.format(previous.weightKg) + " kg × " : "") +
                            workoutNumber.format(previous.repetitions) + " reps" +
                            (previous.weightKg > 0 ? "" : " · sem carga")}
                      </small>
                    )}
                  </div>
                );
              })}
              <div className="ev-session-actions">
                {item.exercise.kind !== "cardio" && <button className="ev-text-button" onClick={() => addSet(exerciseIndex)}>
                  <Plus size={15} /> Adicionar série
                </button>}
                {session.length > 1 && (
                  <button className="ev-text-button" onClick={() => onChange(session.filter((_, index) => index !== exerciseIndex))}>
                    Retirar exercício
                  </button>
                )}
              </div>
              </details>
            </Card>
            );
          })}
          {rest > 0 && (
            <div className="ev-rest-banner">
              <Droplets size={17} /> Descanso{" "}
              <b>
                {Math.floor(rest / 60)
                  .toString()
                  .padStart(2, "0")}
                :{(rest % 60).toString().padStart(2, "0")}
              </b>
              <button onClick={() => setRest(0)}>Pular</button>
            </div>
          )}
        </div>
        <footer className="ev-session-footer">
          <span>
            {completed}/{count} séries · {time}
          </span>
          <button className="ev-button" onClick={onFinish} disabled={busy || completed === 0 || session.some(item => item.sets.some(set =>
            set.weightKg < 0 || set.weightKg > 10000 || set.repetitions > 1000 || (set.completed && set.repetitions < 1)
          ))}>
            <Activity size={17} /> Finalizar e salvar
          </button>
        </footer>
      </section>
    </div>
  );
}

const styles = `
.ev-app{--bg:#0a0d0b;--surface:#121713;--surface2:#181e19;--border:#252d26;--lime:#b8f23d;--muted:#8c958c;--text:#f4f6f2;min-height:100vh;background:var(--bg);color:var(--text);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14px}.ev-app *{box-sizing:border-box}.ev-mark{width:24px;height:24px;display:inline-block;background:var(--lime,#b8f23d);border-radius:8px;transform:rotate(-12deg);position:relative;flex:none}.ev-mark:after{content:"";position:absolute;width:7px;height:18px;background:#0a0d0b;left:9px;top:3px;border-radius:5px;transform:rotate(24deg)}.ev-sidebar{width:230px;position:fixed;inset:0 auto 0 0;background:#0e120f;border-right:1px solid #1d241e;padding:30px 17px 18px;display:flex;flex-direction:column;z-index:3}.ev-brand{display:flex;align-items:center;gap:11px;font-size:16px;font-weight:800;letter-spacing:.18em;padding:0 13px 42px}.ev-side-label,.ev-eyebrow{font-size:10px;letter-spacing:.16em;font-weight:750;color:#819083}.ev-side-label{padding:0 13px 12px}.ev-sidebar nav{display:grid;gap:5px}.ev-nav{width:100%;display:flex;align-items:center;gap:13px;padding:12px 13px;border:0;border-radius:10px;background:transparent;color:#9ba49b;text-align:left;cursor:pointer;font-size:13px}.ev-nav:hover,.ev-nav.active{background:#1a211b;color:#c4f44d}.ev-side-user{margin-top:auto;border-top:1px solid #252d26;padding:19px 7px 4px;display:flex;align-items:center;gap:11px}.ev-avatar{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#263223;color:#c4f44d;font-weight:700}.ev-side-user b,.ev-side-user small{display:block}.ev-side-user b{font-size:12px}.ev-side-user small{margin-top:3px;font-size:10px;color:var(--muted)}.ev-main{margin-left:230px;min-height:100vh}.ev-topbar{height:72px;border-bottom:1px solid #1d241e;display:flex;align-items:center;justify-content:flex-end;padding:0 5.5%;gap:20px}.ev-date{font-size:12px;color:#a3aca3;text-transform:capitalize}.ev-icon-button{border:0;background:transparent;color:#9ca59c;display:inline-grid;place-items:center;padding:8px;border-radius:8px;cursor:pointer}.ev-icon-button:hover{background:#202720;color:var(--lime)}.ev-icon-button:disabled{opacity:.5;cursor:wait}.ev-mobile-brand{display:none}.ev-content{max-width:1320px;margin:0 auto;padding:38px 5.5% 70px}.ev-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;margin:0 0 28px}.ev-heading h1{font-size:clamp(27px,3vw,37px);letter-spacing:-.045em;margin:9px 0 5px;font-weight:720}.ev-heading p,.ev-card p{font-size:13px;color:var(--muted);margin:0;line-height:1.6}.ev-grid{display:grid;gap:15px}.ev-summary-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.ev-card{background:linear-gradient(145deg,#141a15,#111612);border:1px solid var(--border);border-radius:16px;padding:21px;min-width:0}.ev-card-title{display:flex;align-items:center;gap:10px;font-size:12px;color:#c5cdc4}.ev-iconbox{width:34px;height:34px;background:#283522;color:#b8f23d;border-radius:10px;display:inline-grid;place-items:center;flex:none}.ev-iconbox.orange{background:#332719;color:#ffc76b}.ev-iconbox.blue{background:#192b30;color:#75d8e4}.ev-iconbox.purple{background:#292336;color:#c19cff}.ev-big-number{font-size:34px;letter-spacing:-.055em;font-weight:700;margin:18px 0 5px}.ev-big-number small,.ev-macro-value small{font-size:13px;color:#9ba49b;font-weight:500;letter-spacing:0}.ev-subtle{font-size:11px;color:#8b958b}.ev-link,.ev-text-button{display:inline-flex;align-items:center;gap:5px;background:none;border:0;color:#b8f23d;font-size:11px;font-weight:650;cursor:pointer}.ev-link{margin-top:16px;padding:0}.ev-meter{height:5px;background:#283028;border-radius:9px;overflow:hidden;margin:15px 0 8px}.ev-meter span{height:100%;display:block;border-radius:inherit;background:#b8f23d;transition:width .25s}.ev-meter span.orange{background:#ffc76b}.ev-meter span.blue{background:#75d8e4}.ev-meter span.purple{background:#c19cff}.ev-between{display:flex;justify-content:space-between;font-size:10px;color:#909a90}.ev-small-stat{display:flex;justify-content:space-between;margin-top:13px;padding-top:11px;border-top:1px solid #252d26;color:#99a199;font-size:11px}.ev-small-stat b{color:#e8eee7}.ev-water-actions{display:flex;gap:7px;margin-top:13px}.ev-water-actions button{border:1px solid #2d382d;background:#1a211b;color:#c0ef4a;border-radius:7px;padding:7px 9px;font-size:10px;cursor:pointer}.ev-water-actions button:last-child{margin-left:auto;color:#a2aaa2}.ev-home-lower{grid-template-columns:1.05fr .95fr;margin-top:16px}.ev-hero-card{background:linear-gradient(120deg,#182116,#131914 65%,#192116);position:relative;overflow:hidden;min-height:260px;padding:28px}.ev-hero-card h2{font-size:24px;letter-spacing:-.04em;max-width:340px;line-height:1.2;margin:15px 0 8px;position:relative;z-index:1}.ev-hero-card p{max-width:310px;position:relative;z-index:1;margin-bottom:20px}.ev-hero-orbit{position:absolute;right:26px;bottom:26px;width:105px;height:105px;border-radius:50%;border:1px solid #425337;display:grid;place-items:center;color:#b8f23d;opacity:.55}.ev-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border:1px solid var(--lime);border-radius:9px;background:var(--lime);color:#10150b;font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap}.ev-button:hover{background:#ccff56}.ev-button:disabled{opacity:.55;cursor:not-allowed}.ev-button-secondary{background:#1a211b;border-color:#33402e;color:#c3ef55}.ev-button-secondary:hover{background:#242e23}.ev-row-title{display:flex;align-items:center;justify-content:space-between;gap:12px}.ev-row-title h2,.ev-card h2{font-size:17px;letter-spacing:-.025em;margin:7px 0 3px}.ev-row-title .ev-link{margin:0}.ev-month-count{font-size:35px;font-weight:700;letter-spacing:-.05em;margin-top:19px}.ev-month-count span{font-size:14px;color:#687168}.ev-recent{margin-top:16px}.ev-list-row,.ev-meal-row{display:flex;align-items:center;gap:11px;padding:12px 0;border-top:1px solid #252d26}.ev-list-row>span:nth-child(2),.ev-meal-main{flex:1;min-width:0}.ev-list-row b,.ev-list-row small,.ev-meal-row b,.ev-meal-row small{display:block}.ev-list-row b,.ev-meal-row b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ev-list-row small,.ev-meal-row small{font-size:10px;color:#879187;margin-top:4px}.ev-status{font-size:10px;color:#b8f23d;white-space:nowrap}.ev-empty-inline{font-size:12px;color:#828d83;padding:12px 0}.ev-latest-weight{border-top:1px solid #252d26;padding-top:13px;margin-top:12px;font-size:11px;color:#8d988e;display:flex;justify-content:space-between}.ev-latest-weight b{color:#e8eee7}.ev-bottom-nav{display:none}.ev-toast{position:fixed;z-index:20;bottom:26px;right:26px;background:#d1fa70;color:#17200e;padding:12px 18px;border-radius:10px;box-shadow:0 8px 30px #0008;font-weight:650;font-size:12px;max-width:min(420px,calc(100vw - 30px))}.ev-search{display:flex;align-items:center;gap:10px;background:#121713;border:1px solid #29322a;color:#778278;border-radius:10px;padding:0 13px;height:46px;margin-bottom:20px}.ev-search input{flex:1;min-width:0;background:none;border:0;outline:0;color:#f4f6f2;font:inherit}.ev-search input::placeholder{color:#747f75}.ev-workout-progress{display:flex;justify-content:space-between;align-items:center;margin-bottom:19px;background:linear-gradient(110deg,#172116,#121713)}.ev-workout-progress h2{margin:8px 0 3px;font-size:18px}.ev-workout-progress p{font-size:11px}.ev-progress-ring{width:57px;height:57px;display:grid;place-items:center;border:3px solid #34442a;border-top-color:#b8f23d;border-right-color:#b8f23d;border-radius:50%;font-size:12px;color:#c9f65b}.ev-section-title{font-size:14px;font-weight:700;margin:0 0 13px;display:flex;align-items:center;justify-content:space-between}.ev-section-title span{color:#869187;font-size:10px;font-weight:500}.ev-exercise-group{margin:24px 0}.ev-exercise-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.ev-exercise{padding:17px}.ev-exercise-top{display:flex;align-items:center;justify-content:space-between;color:#8d998d;font-size:10px}.ev-exercise h3{font-size:15px;margin:13px 0 6px}.ev-exercise p{font-size:11px;min-height:50px}.ev-exercise-meta{display:flex;align-items:center;gap:6px;color:#a1aaa1;font-size:10px;margin:12px 0}.ev-exercise-meta i{height:3px;width:3px;border-radius:50%;background:#657065}.ev-exercise .ev-button{width:100%;margin-top:4px}.ev-history-card{margin-top:28px}.ev-macro-grid{grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:16px}.ev-macro-value{font-size:25px;font-weight:700;margin-top:17px;letter-spacing:-.04em}.ev-nutrition-columns{display:grid;grid-template-columns:1.05fr .95fr;gap:15px}.ev-count-pill{border:1px solid #35402f;border-radius:18px;padding:5px 9px;color:#b8f23d;font-size:10px}.ev-meal-row{gap:9px}.ev-meal-row strong{font-size:11px;white-space:nowrap}.ev-icon-button.danger:hover{color:#ff7373}.ev-empty{min-height:150px;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;gap:8px;color:#8f9a90}.ev-empty b{font-size:12px;color:#d8ded7}.ev-empty small{max-width:260px;font-size:11px}.ev-food-search{margin:15px 0 9px;height:41px}.ev-text-button{padding:7px 0;white-space:nowrap}.ev-food-results{max-height:244px;overflow:auto}.ev-food-result{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;background:transparent;color:#dfe6df;border:0;border-bottom:1px solid #252d26;padding:10px 5px;cursor:pointer}.ev-food-result:hover,.ev-food-result.selected{color:#c6f653;background:#1a211b}.ev-food-result b,.ev-food-result small{display:block}.ev-food-result b{font-size:11px}.ev-food-result small{font-size:10px;color:#889288;margin-top:4px}.ev-add-food{border-top:1px solid #29322a;margin-top:10px;padding-top:10px}.ev-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:15px 0}.ev-field{display:flex;flex-direction:column;gap:6px;min-width:0}.ev-field>span{font-size:10px;color:#a2aca2}.ev-field input,.ev-field select,.ev-inline-form input,.ev-set-row input:not([type=checkbox]){height:38px;width:100%;border:1px solid #303a31;background:#0f1410;color:#f4f6f2;padding:0 10px;border-radius:8px;outline:0;font:inherit}.ev-field input:focus,.ev-field select:focus,.ev-inline-form input:focus{border-color:#8cad38}.ev-field select option{background:#131813}.ev-full-button{width:100%;margin-top:12px}.ev-inline-form{display:flex;gap:8px}.ev-inline-form input{width:120px}.ev-inline-form .ev-button{height:38px}.ev-chart-card{margin-bottom:16px}.ev-chart{height:220px;display:flex;align-items:flex-end;gap:clamp(10px,4vw,40px);padding:24px 8px 4px;overflow:auto}.ev-chart-column{display:flex;align-items:center;flex-direction:column;justify-content:flex-end;min-width:36px;height:100%;gap:6px}.ev-chart-number{font-size:9px;color:#d5e0d0}.ev-chart-bar{width:22px;max-height:120px;min-height:12px;background:linear-gradient(#b8f23d,#658e27);border-radius:6px 6px 2px 2px}.ev-chart-column small{font-size:9px;color:#839083;white-space:nowrap}.ev-inline-form input::-webkit-inner-spin-button,.ev-field input::-webkit-inner-spin-button{opacity:.5}.ev-settings-card{margin-bottom:16px}.ev-profile-form{grid-template-columns:repeat(2,minmax(0,1fr));max-width:720px}.ev-goals-grid{grid-template-columns:repeat(3,minmax(0,1fr));max-width:920px}.ev-about{display:flex;align-items:center;gap:12px;padding:20px;color:#dfe7dd}.ev-about b,.ev-about small{display:block}.ev-about b{font-size:12px;letter-spacing:.15em}.ev-about small{font-size:10px;color:#819082;margin-top:4px}.ev-about-tag{margin-left:auto;font-size:9px;letter-spacing:.13em;color:#758175}.ev-modal-backdrop{position:fixed;z-index:10;inset:0;background:#050806d9;display:grid;place-items:center;padding:20px}.ev-session-modal{width:min(780px,100%);max-height:min(92vh,900px);display:flex;flex-direction:column;background:#101511;border:1px solid #343e34;border-radius:18px;box-shadow:0 25px 100px #000a;overflow:hidden}.ev-session-header,.ev-session-footer{padding:16px 20px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #29312a}.ev-session-header h2{font-size:17px;margin:4px 0 0}.ev-session-time{margin-left:auto;display:flex;align-items:center;gap:7px;color:#c7f35b;font-weight:700}.ev-session-body{overflow:auto;padding:17px 20px}.ev-session-progress{font-size:11px;color:#98a398;margin:4px 0 18px}.ev-session-progress .ev-meter{margin:8px 0}.ev-session-exercise{padding:15px;margin-bottom:12px}.ev-session-exercise h3{font-size:14px;margin:0 0 3px}.ev-session-exercise .ev-row-title small{color:#899489;font-size:10px}.ev-set-header,.ev-set-row{display:grid;grid-template-columns:.5fr 1fr 1fr .6fr;align-items:center;gap:10px;text-align:center}.ev-set-header{margin-top:17px;padding:0 5px 7px;color:#7f8b80;font-size:9px;letter-spacing:.08em}.ev-set-row{padding:6px 5px;border-top:1px solid #242c25}.ev-set-row.done{background:#1b2517}.ev-set-row>b{font-size:12px}.ev-set-row input:not([type=checkbox]){height:34px;text-align:center}.ev-set-row input[type=checkbox]{accent-color:#b8f23d;width:17px;height:17px;justify-self:center}.ev-session-exercise .ev-text-button{margin-top:8px}.ev-rest-banner{display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid #36432d;background:#1b2417;color:#b9ef53;border-radius:10px;margin:8px 0}.ev-rest-banner b{font-variant-numeric:tabular-nums}.ev-rest-banner button{margin-left:auto;border:0;background:none;color:#d3e9ac;font-size:11px;cursor:pointer}.ev-session-footer{border-top:1px solid #29312a;border-bottom:0;justify-content:space-between;font-size:11px;color:#97a197}.ev-bottom-nav button,.ev-water-actions button,.ev-nav,.ev-icon-button,.ev-link,.ev-text-button,.ev-button,.ev-food-result,.ev-rest-banner button{transition:background .16s ease,color .16s ease,border-color .16s ease}@media(max-width:1100px){.ev-exercise-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ev-content{padding-left:4%;padding-right:4%}.ev-sidebar{width:205px}.ev-main{margin-left:205px}}@media(max-width:760px){.ev-sidebar{display:none}.ev-main{margin:0}.ev-topbar{height:58px;justify-content:space-between;padding:0 18px}.ev-mobile-brand{display:flex;padding:0;font-size:13px}.ev-mobile-brand .ev-mark{width:20px;height:20px}.ev-mobile-brand .ev-mark:after{left:7px;top:2px;height:16px}.ev-date{font-size:10px}.ev-content{padding:26px 17px calc(96px + env(safe-area-inset-bottom))}.ev-heading{align-items:flex-start;flex-direction:column;margin-bottom:20px}.ev-heading h1{font-size:29px}.ev-heading>.ev-button{align-self:stretch}.ev-summary-grid{grid-template-columns:1fr 1fr}.ev-summary-grid>.ev-card:last-child{grid-column:1/-1}.ev-card{padding:16px;border-radius:14px}.ev-big-number{font-size:29px}.ev-home-lower,.ev-nutrition-columns{grid-template-columns:1fr}.ev-hero-card{min-height:228px}.ev-hero-orbit{right:18px;bottom:20px;width:76px;height:76px}.ev-home-lower .ev-card+.ev-card{margin-top:0}.ev-bottom-nav{position:fixed;z-index:5;display:grid;grid-template-columns:repeat(5,1fr);inset:auto 0 0;background:#101511f5;border-top:1px solid #283129;padding:7px 7px calc(7px + env(safe-area-inset-bottom));backdrop-filter:blur(15px)}.ev-bottom-nav button{border:0;background:none;color:#818c82;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:5px 0;cursor:pointer;font-size:9px}.ev-bottom-nav button.active{color:#c0f34b}.ev-bottom-nav button span{font-weight:600}.ev-toast{bottom:calc(83px + env(safe-area-inset-bottom));left:14px;right:14px;text-align:center}.ev-exercise-grid{grid-template-columns:1fr}.ev-exercise p{min-height:0}.ev-macro-grid{grid-template-columns:1fr 1fr}.ev-inline-form{align-self:stretch;width:100%}.ev-inline-form input{flex:1;width:auto}.ev-profile-form,.ev-goals-grid{grid-template-columns:1fr 1fr}.ev-about-tag{display:none}.ev-modal-backdrop{padding:0;align-items:end}.ev-session-modal{width:100%;max-height:94vh;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}.ev-session-header,.ev-session-footer{padding:13px 15px}.ev-session-body{padding:13px 15px}.ev-session-footer{gap:8px}.ev-session-footer .ev-button{padding:10px;font-size:11px}.ev-heading:has(.ev-inline-form){width:100%}.ev-chart{gap:18px}}@media(max-width:390px){.ev-summary-grid{grid-template-columns:1fr}.ev-summary-grid>.ev-card:last-child{grid-column:auto}.ev-profile-form,.ev-goals-grid{grid-template-columns:1fr}.ev-macro-grid{gap:9px}.ev-macro-grid .ev-card{padding:13px}.ev-macro-value{font-size:21px}.ev-heading h1{font-size:27px}.ev-water-actions button{padding:7px}.ev-date{font-size:9px}}
`;
