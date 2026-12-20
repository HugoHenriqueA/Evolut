import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { Pedometer } from "expo-sensors";
import { Platform } from "react-native";
import { appendPoint, pauseSession, resumeSession, type Kind, type Session } from "./model";
import { readHealthSteps, requestHealthSteps } from "./health-steps";

const KEY = "evolut.tracking.v1";
export const TASK = "evolut-background-location";
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const result = queue.then(fn, fn);
  queue = result.then(() => undefined, () => undefined);
  return result;
}
async function read(): Promise<Session | null> {
  const value = await AsyncStorage.getItem(KEY);
  return value ? JSON.parse(value) as Session : null;
}
async function write(s: Session | null) {
  if (s) await AsyncStorage.setItem(KEY, JSON.stringify(s));
  else await AsyncStorage.removeItem(KEY);
}
export const loadSession = () => serial(read);
export const clearSession = () => serial(() => write(null));
export const updateSteps = (steps: number | null) => serial(async () => {
  const s = await read();
  if (s?.phase === "recording" && s.stepsReliable) await write({ ...s, steps });
});
export const invalidateSteps = () => serial(async () => {
  const s = await read();
  if (s?.phase === "recording") await write({ ...s, steps: null, stepsReliable: false });
});

// Defined at module scope so Expo can invoke it without mounting the UI.
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error || !data?.locations) return;
  return serial(async () => {
    let s = await read();
    if (!s || s.phase !== "recording") return;
    for (const location of [...data.locations].sort((a, b) => a.timestamp - b.timestamp)) {
      s = appendPoint(s, {
        lat: location.coords.latitude, lon: location.coords.longitude,
        time: location.timestamp, segment: s.segment,
      }, location.coords.accuracy);
    }
    await write(s);
  });
});

async function startLocation(kind: Kind) {
  if (kind === "steps") return;
  await Location.startLocationUpdatesAsync(TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: 5000, distanceInterval: 5,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: "Evolut Fit · atividade em andamento",
      notificationBody: "Seu percurso está sendo registrado. Abra o app para pausar ou finalizar.",
      notificationColor: "#b5ec36",
    },
  });
}
async function stopLocation() {
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
}
export async function requestPermissions(kind: Kind) {
  if (kind !== "steps") {
    const foreground = await Location.requestForegroundPermissionsAsync();
    if (foreground.status !== "granted") throw new Error("Permita a localização para registrar o percurso.");
    const background = await Location.requestBackgroundPermissionsAsync();
    if (background.status !== "granted") throw new Error("Permita a localização em segundo plano para continuar com a tela bloqueada.");
  }
  const healthConnectSteps = await requestHealthSteps();
  let motion = false;
  try { motion = (await Pedometer.requestPermissionsAsync()).status === "granted"; }
  catch { /* Sensor opcional. */ }
  return { motion, healthConnectSteps };
}
export async function beginSession(owner: string, kind: Kind, healthConnectSteps = false) {
  const now = Date.now();
  const s: Session = { id: `native-${now}-${Math.random().toString(36).slice(2)}`, owner, kind,
    startedAt: now, phase: "recording", activeSince: now, intervals: [], points: [],
    distance: 0, segment: 0, steps: null, stepsReliable: true, healthConnectSteps };
  await serial(() => write(s));
  try { await startLocation(kind); }
  catch (e) { await serial(() => write(null)); throw e; }
  return s;
}
export async function pauseTracking(at = Date.now()) {
  const s = await serial(async () => {
    const current = await read();
    if (!current) return null;
    const next = pauseSession(current, at);
    await write(next);
    return next;
  });
  await stopLocation();
  return s;
}
export async function resumeTracking() {
  const s = await serial(async () => {
    const current = await read();
    if (!current) return null;
    const next = resumeSession(current, Date.now());
    await write(next);
    return next;
  });
  if (s) {
    try { await startLocation(s.kind); }
    catch (e) { await pauseTracking(); throw e; }
  }
  return s;
}
export async function finishTracking() {
  const paused = await pauseTracking();
  if (!paused) return null;
  let steps = paused.steps;
  if (Platform.OS === "android" && paused.healthConnectSteps) {
    const healthSteps = await readHealthSteps(paused.intervals);
    if (healthSteps !== null) steps = healthSteps;
  }
  if (Platform.OS === "ios") {
    try {
      const counts = await Promise.all(paused.intervals.map(i => Pedometer.getStepCountAsync(new Date(i.start), new Date(i.end))));
      if (counts.length) steps = counts.reduce((n, c) => n + c.steps, 0);
    } catch { steps = null; }
  }
  const result = { ...paused, phase: "review" as const, steps };
  await serial(() => write(result));
  return result;
}
export async function recoverSession() {
  const s = await loadSession();
  if (s?.phase === "recording" && s.kind === "steps" && s.healthConnectSteps &&
      s.activeSince !== null && Date.now() - s.activeSince < 86400000) return s;
  if (s?.phase === "recording" && (s.kind === "steps" || !(await Location.hasStartedLocationUpdatesAsync(TASK)))) {
    return pauseTracking(Math.max(s.activeSince ?? s.startedAt, s.points.at(-1)?.time ?? s.activeSince ?? s.startedAt));
  }
  return s;
}
