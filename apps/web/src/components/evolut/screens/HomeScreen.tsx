"use client";

import { launchOffer, planPrice } from "@/lib/plans";
import { CloseButton, WindowLink } from "@/components/window-navigation";
import LocaleNumberInput from "../LocaleNumberInput";
import { dailyReflection } from "../daily-reflection";
import type { WorkoutSuggestion } from "../intake-plan";
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Clock3,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  ListChecks,
  MapPin,
  Moon,
  Sun,
  TrendingDown,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { diaryFocus, type DiaryFocus } from "./NutritionIntakeQuestionnaire";

export type HomeScreenData = {
  profile: {
    name: string;
    weightKg: number;
    initialWeightKg: number;
    goals: {
      weightKg: number;
      waterMl: number;
      calories: number;
      proteinGrams: number;
      workoutsPerMonth: number;
    };
  };
  hydrationTotalMl: number;
  meals: Array<{ calories: number; proteinGrams: number }>;
  workoutsThisMonth: number;
  workouts: Array<{ id: string; name: string; startedAt: number; durationSeconds?: number }>;
  weightLogs: Array<{ id: string; day: string; weightKg: number; createdAt: number }>;
};

type WeatherContext = {
  city: string;
  temperature: number;
  description: string;
  code: number;
  isDay: boolean;
  timeZone?: string;
};
let weatherCache: { timestamp: number; value: WeatherContext } | undefined;
const weatherCacheMs = 15 * 60 * 1000;

function cachedWeather() {
  return weatherCache && Date.now() - weatherCache.timestamp < weatherCacheMs ? weatherCache.value : null;
}
type City = {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};


type WeatherPreference = City | "denied" | null;
const weatherPreferenceKey = "evolut:weather-location";
let weatherPreference: WeatherPreference = null;

function readWeatherPreference(): WeatherPreference {
  try {
    const stored = window.localStorage.getItem(weatherPreferenceKey);
    if (stored === "denied") return "denied";
    if (stored) {
      const city = JSON.parse(stored) as City | null;
      if (city && typeof city.name === "string" && Number.isFinite(city.latitude) &&
        Number.isFinite(city.longitude)) return city;
    }
  } catch {
    // The weather picker also works when storage is unavailable.
  }
  return weatherPreference;
}

function saveWeatherPreference(value: WeatherPreference) {
  weatherPreference = value;
  try {
    if (value === null) window.localStorage.removeItem(weatherPreferenceKey);
    else window.localStorage.setItem(weatherPreferenceKey, value === "denied" ? value : JSON.stringify(value));
  } catch {
    // Keep the choice in memory for this session.
  }
}

export function greeting(date: Date, timeZone?: string) {
  const hour = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone }).format(date),
  );
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

function weatherDescription(code: number) {
  if (code === 0) return "Céu limpo";
  if ([1, 2].includes(code)) return "Parcialmente nublado";
  if (code === 3) return "Nublado";
  if ([45, 48].includes(code)) return "Neblina";
  if ([51, 53, 55, 56, 57].includes(code)) return "Garoa";
  if ([61, 63, 65, 66, 67].includes(code)) return "Chuva";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Neve";
  if ([80, 81, 82].includes(code)) return "Pancadas de chuva";
  if ([95, 96, 99].includes(code)) return "Tempestade";
  return "Condição do tempo";
}

function locate(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Geolocalização indisponível"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      reject,
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 15 * 60 * 1000 },
    );
  });
}

async function loadWeather(selected?: City): Promise<WeatherContext> {
  const { latitude, longitude } = selected ?? (await locate());
  const geocodeUrl = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
  geocodeUrl.searchParams.set("latitude", latitude.toFixed(2));
  geocodeUrl.searchParams.set("longitude", longitude.toFixed(2));
  geocodeUrl.searchParams.set("localityLanguage", "pt");
  const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
  forecastUrl.searchParams.set("latitude", latitude.toFixed(2));
  forecastUrl.searchParams.set("longitude", longitude.toFixed(2));
  forecastUrl.searchParams.set("current", "temperature_2m,weather_code,is_day");
  forecastUrl.searchParams.set("temperature_unit", "celsius");
  forecastUrl.searchParams.set("timezone", "auto");
  type Locality = {
    city?: string;
    locality?: string;
    principalSubdivisionCode?: string;
    countryCode?: string;
    countryName?: string;
  };
  const [geo, forecast] = await Promise.all([
    selected
      ? Promise.resolve<Locality>({})
      : fetch(geocodeUrl, { signal: AbortSignal.timeout(7000) })
          .then(async (response): Promise<Locality> =>
            response.ok ? ((await response.json()) as Locality) : {},
          )
          .catch((): Locality => ({})),
    fetch(forecastUrl, { signal: AbortSignal.timeout(7000) }).then((response) => {
      if (!response.ok) throw new Error("Clima indisponível");
      return response.json();
    }),
  ]);
  const current = forecast.current;
  if (!current || !Number.isFinite(current.temperature_2m)) throw new Error("Clima indisponível");
  let state = String(geo.principalSubdivisionCode ?? "");
  if (state.startsWith("BR-")) state = state.slice(3);
  const city = selected
    ? [selected.name, selected.admin1, selected.country].filter(Boolean).join(", ")
    : [geo.city || geo.locality, geo.countryCode === "BR" ? state : geo.countryName]
        .filter(Boolean)
        .join(", ") || "Sua região";
  return {
    city,
    temperature: Math.round(current.temperature_2m),
    description: weatherDescription(Number(current.weather_code)),
    code: Number(current.weather_code),
    isDay: Boolean(current.is_day),
    timeZone: typeof forecast.timezone === "string" ? forecast.timezone : selected?.timezone,
  };
}

function WeatherIcon({ code, isDay }: { code: number; isDay: boolean }) {
  if (code === 0) return isDay ? <Sun size={15} /> : <Moon size={15} />;
  if ([1, 2].includes(code)) return <CloudSun size={15} />;
  if ([45, 48].includes(code)) return <CloudFog size={15} />;
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle size={15} />;
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return <CloudRain size={15} />;
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <CloudSnow size={15} />;
  if ([95, 96, 99].includes(code)) return <CloudLightning size={15} />;
  return <Cloud size={15} />;
}

export function HomeScreen({
  data,
  day,
  busy,
  focus,
  onNavigate,
  onWater,
  onUndo,
  onStart,
  onMovement,
  nextWorkout,
  children,
  routineFooter,
  resumeWorkout,
}: {
  data: HomeScreenData;
  day: string;
  busy: boolean;
  focus?: DiaryFocus[];
  onNavigate: (screen: "nutrition" | "evolution" | "workouts" | "more") => void;
  onWater: (amountMl: number) => Promise<boolean>;
  onUndo: () => void;
  onStart: () => void;
  onMovement: () => void;
  children?: ReactNode;
  routineFooter?: ReactNode;
  resumeWorkout?: ReactNode;
  nextWorkout?: WorkoutSuggestion;
}) {
  const [custom, setCustom] = useState("");
  const routine = useRef<HTMLDetailsElement>(null);
  const openHydration = () => {
    if (routine.current) routine.current.open = true;
    document.getElementById("ev-hydration")?.focus();
  };
  const [weather, setWeather] = useState(cachedWeather);
  const [weatherStatus, setWeatherStatus] = useState<"idle" | "loading" | "error">("idle");
  const weatherRequest = useRef(0);
  const weatherLoading = useRef(false);
  const weatherControl = useRef<HTMLButtonElement>(null);
  const [searching, setSearching] = useState(false);
  const [cityName, setCityName] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [cityMessage, setCityMessage] = useState("");
  const [now, setNow] = useState(() => new Date());
  const calories = data.meals.reduce((sum, meal) => sum + meal.calories, 0);
  const protein = data.meals.reduce((sum, meal) => sum + meal.proteinGrams, 0);
  const { profile } = data;
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const requestWeather = useCallback(async (city?: City) => {
    const request = ++weatherRequest.current;
    weatherLoading.current = true;
    setWeatherStatus("loading");
    try {
      const value = await loadWeather(city);
      if (request !== weatherRequest.current) return false;
      saveWeatherPreference(city ?? null);
      weatherCache = { timestamp: Date.now(), value };
      setWeather(value);
      setWeatherStatus("idle");
      return true;
    } catch (error) {
      if (request !== weatherRequest.current) return false;
      if (!city && error && typeof error === "object" && "code" in error && error.code === 1 &&
        !readWeatherPreference()) saveWeatherPreference("denied");
      setWeatherStatus("error");
      return false;
    } finally {
      if (request === weatherRequest.current) weatherLoading.current = false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function refreshWeather() {
      if (document.visibilityState === "hidden" || cachedWeather() || weatherLoading.current) return;
      const request = weatherRequest.current;
      const preference = readWeatherPreference();
      // Without the Permissions API, the geolocation call handles permission itself.
      const permission = typeof preference !== "object" || preference === null
        ? await navigator.permissions?.query({ name: "geolocation" }).catch(() => undefined)
        : undefined;
      if (!active || request !== weatherRequest.current) return;
      if (preference && preference !== "denied") {
        await requestWeather(preference);
      } else if (navigator.geolocation && permission?.state !== "denied" &&
        (preference !== "denied" || permission?.state === "granted")) {
        await requestWeather();
      }
    }

    void refreshWeather();
    const timer = window.setInterval(refreshWeather, weatherCacheMs);
    document.addEventListener("visibilitychange", refreshWeather);
    return () => {
      active = false;
      weatherRequest.current++;
      weatherLoading.current = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshWeather);
    };
  }, [requestWeather]);

  function closeWeatherPicker() {
    setSearching(false);
    weatherControl.current?.focus();
  }

  async function showWeather(city?: City) {
    if (await requestWeather(city)) closeWeatherPicker();
  }
  async function searchCities() {
    setCities([]);
    setCityMessage("Buscando cidades…");
    try {
      const query = new URLSearchParams({ name: cityName.trim(), count: "5", language: "pt" });
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${query}`, {
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw new Error("Busca indisponível");
      const { results = [] } = (await response.json()) as { results?: City[] };
      setCities(results);
      setCityMessage(results.length ? "" : "Nenhuma cidade encontrada. Tente outro nome.");
    } catch {
      setCityMessage("A busca por cidades está indisponível. Tente novamente.");
    }
  }
  const waterTarget = profile.goals.waterMl;
  const waterPercent =
    waterTarget > 0 ? Math.min(100, Math.round((data.hydrationTotalMl / waterTarget) * 100)) : 0;
  const weightDelta =
    profile.weightKg && profile.initialWeightKg ? profile.weightKg - profile.initialWeightKg : 0;
  const number = (value: number) =>
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value || 0);

  return (
    <div className="ev-home-original">
      <div className="ev-home-start">
        <header className="ev-home-greeting-block">
          <div className="ev-home-greeting-row">
            <h1 className="ev-home-greeting">{greeting(now, weather?.timeZone)}, {profile.name.trim().split(/\s+/)[0] || "atleta"}</h1>
            <button ref={weatherControl} type="button" className="ev-home-weather" aria-expanded={searching}
              aria-controls={searching ? "ev-home-weather-picker" : undefined} onClick={() => setSearching(!searching)}>
              <span className="ev-home-weather-icon" aria-hidden="true">
                {weather ? <WeatherIcon code={weather.code} isDay={weather.isDay} /> : <MapPin size={16} />}
              </span>
              <span className="ev-home-weather-text" aria-live="polite">
                {weather ? <>
                  <span className="ev-home-weather-city">{weather.city}</span>
                  <span><strong>{weather.temperature} °C</strong><span aria-hidden="true"> · </span>{weather.description}</span>
                </> : <span>{weatherStatus === "loading" ? "Buscando clima…" : "Clima local"}</span>}
              </span>
            </button>
          </div>
          <p className="ev-home-reflection">{dailyReflection(day)}</p>
          {searching && (
            <section id="ev-home-weather-picker" className="ev-city-picker" aria-labelledby="ev-home-weather-title"
              onKeyDown={(event) => { if (event.key === "Escape") closeWeatherPicker(); }}>
              <div className="evolut-window-title ev-home-weather-picker-header">
                <h2 id="ev-home-weather-title">Clima local</h2>
                <CloseButton label="Fechar clima local" onClick={closeWeatherPicker} />
              </div>
              <button type="button" className="ev-button ev-button-secondary" disabled={weatherStatus === "loading"} onClick={() => void showWeather()}>
                <MapPin size={16} aria-hidden="true" /> Usar minha localização
              </button>
              <form onSubmit={(event) => { event.preventDefault(); void searchCities(); }}>
                <input aria-label="Nome da cidade" required minLength={2} maxLength={80} value={cityName}
                  onChange={(event) => setCityName(event.target.value)} placeholder="Ex.: São Paulo" />
                <button className="ev-button ev-button-secondary" type="submit">Buscar</button>
              </form>
              {cityMessage && <p role="status">{cityMessage}</p>}
              {weatherStatus === "loading" && <p role="status">Buscando localização e clima…</p>}
              {weatherStatus === "error" && <p role="status">Não foi possível carregar o clima. Tente novamente ou escolha sua cidade.</p>}
              {cities.map((city) => (
                <button className="ev-food-result" key={city.id} type="button" disabled={weatherStatus === "loading"}
                  onClick={() => void showWeather(city)}>
                  {[city.name, city.admin1, city.country].filter(Boolean).join(", ")}
                </button>
              ))}
            </section>
          )}
        </header>
        {resumeWorkout ?? <section className="ev-home-workout" aria-labelledby="home-workout-title">
          <header>
            <div>
              <span className="ev-home-label">{nextWorkout ? "SEU TREINO DE HOJE" : "TREINOS"}</span>
              <h2 id="home-workout-title">{nextWorkout?.name ?? "Opções de treino"}</h2>
            </div>
            <DumbbellIcon />
          </header>
          {nextWorkout?.reason && <p className="ev-subtle">{nextWorkout.reason}</p>}
          {nextWorkout && (
            <div className="ev-home-workout-meta">
              <span>
                <ListChecks size={15} /> {nextWorkout.exerciseIds.length} {nextWorkout.exerciseIds.length === 1 ? "exercício" : "exercícios"}
              </span>
              {nextWorkout.estimatedMinutes > 0 && <span><Clock3 size={15} /> {nextWorkout.estimatedMinutes === nextWorkout.estimatedMaxMinutes ? "~" + nextWorkout.estimatedMinutes : nextWorkout.estimatedMinutes + "–" + nextWorkout.estimatedMaxMinutes} min</span>}
            </div>
          )}
          <button type="button" onClick={onStart}>
            VER MEUS TREINOS <ArrowRight size={16} />
          </button>
        </section>}
        <div className="ev-home-quick-actions">
          <button type="button" className="ev-button ev-button-secondary"
            onClick={openHydration}>
            <Droplets size={18} aria-hidden="true" /> Registrar água
          </button>
          <button type="button" className="ev-button ev-button-secondary" onClick={onMovement}>
            <Footprints size={18} aria-hidden="true" /> Caminhar ou correr
          </button>
        </div>
        {children}
      </div>
      <details className="ev-home-routine ev-card" ref={routine}>
        <summary><ChevronDown size={17} aria-hidden="true" /> Mais da sua rotina</summary>
        <div className="ev-home-routine-body">
          <small className="ev-home-routine-date">
            {new Intl.DateTimeFormat("pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: weather?.timeZone,
            }).format(now)}
          </small>
          {!!focus?.length && (
            <section className="ev-diary-shortcuts" aria-label="Atalhos do diário">
              {focus.map((key) => (
                <button
                  key={key}
                  className="ev-button ev-button-secondary"
                  onClick={() => {
                    if (key === "water") openHydration();
                    else onNavigate(key);
                  }}
                >
                  {diaryFocus[key]}
                </button>
              ))}
            </section>
          )}
          <section className="ev-home-weight">
            <div className="ev-home-card-head">
              <div>
                <span className="ev-home-label">PESO ATUAL</span>
                <strong className="ev-home-weight-value">
                  {profile.weightKg ? number(profile.weightKg) : "—"}
                  <small> kg</small>
                </strong>
              </div>
              <span className={weightDelta <= 0 ? "ev-home-trend positive" : "ev-home-trend"}>
                <TrendingDown size={16} />
                {weightDelta ? `${weightDelta > 0 ? "+" : ""}${number(weightDelta)} kg` : "Comece hoje"}
              </span>
            </div>
            <div className="ev-home-goal">
              <span>Meta</span>
              <b>{profile.goals.weightKg ? `${number(profile.goals.weightKg)} kg` : "a definir"}</b>
              <span className="ev-home-goal-percent">
                {profile.weightKg && profile.goals.weightKg
                  ? `${Math.max(0, Math.min(100, Math.round((1 - Math.abs(profile.weightKg - profile.goals.weightKg) / Math.max(profile.weightKg, profile.goals.weightKg)) * 100)))}%`
                  : "—"}
              </span>
            </div>
            <div className="ev-home-progress">
              <span
                style={{
                  width: `${profile.weightKg && profile.goals.weightKg ? Math.max(0, Math.min(100, (1 - Math.abs(profile.weightKg - profile.goals.weightKg) / Math.max(profile.weightKg, profile.goals.weightKg)) * 100)) : 0}%`,
                }}
              />
            </div>
            <button onClick={() => onNavigate("evolution")}>Acompanhar evolução →</button>
          </section>
          <section className="ev-home-section">
            <div className="ev-home-section-head">
              <div>
                <span>HOJE</span>
                <h2>Nutrição</h2>
              </div>
              <button onClick={() => onNavigate("nutrition")}>Ver detalhes →</button>
            </div>
            <div className="ev-home-nutrition">
              <article>
                <span>
                  <Flame size={17} />
                </span>
                <small>CALORIAS</small>
                <strong>
                  {number(calories)} <i>/ {number(profile.goals.calories)}</i>
                </strong>
                <div className="ev-home-progress">
                  <span
                    style={{
                      width: `${profile.goals.calories ? Math.min(100, (calories / profile.goals.calories) * 100) : 0}%`,
                    }}
                  />
                </div>
              </article>
              <article>
                <span>
                  <Activity size={17} />
                </span>
                <small>PROTEÍNA</small>
                <strong>
                  {number(protein)} <i>/ {number(profile.goals.proteinGrams)} g</i>
                </strong>
                <div className="ev-home-progress">
                  <span
                    style={{
                      width: `${profile.goals.proteinGrams ? Math.min(100, (protein / profile.goals.proteinGrams) * 100) : 0}%`,
                    }}
                  />
                </div>
              </article>
            </div>
          </section>
          <section className="ev-home-hydration" id="ev-hydration" tabIndex={-1}>
            <header>
              <div className="ev-home-hydration-title">
                <span>
                  <Droplets size={18} />
                </span>
                <div>
                  <small>HIDRATAÇÃO</small>
                  <h3>{number(data.hydrationTotalMl)} ml</h3>
                </div>
              </div>
              <b>{waterPercent}%</b>
            </header>
            <div className="ev-home-progress">
              <span style={{ width: `${waterPercent}%` }} />
            </div>
            <div className="ev-home-water-shortcuts">
              {[200, 300, 500].map((amount) => (
                <button key={amount} disabled={busy} onClick={() => void onWater(amount)}>
                  +{amount} ml
                </button>
              ))}
            </div>
            <label htmlFor="ev-water-custom">Outro valor</label>
            <div className="ev-home-custom">
              <div className="ev-water-input">
              <LocaleNumberInput
                id="ev-water-custom"
                min={1}
                max={10000}
                decimals={1}
                placeholder="473"
                value={custom}
                onValueChange={setCustom}
              />
              <span aria-hidden="true">ml</span>
              </div>
              <button
                disabled={busy || !(Number(custom) >= 1 && Number(custom) <= 10000)}
                onClick={async () => {
                  if (await onWater(Number(custom))) setCustom("");
                }}
              >
                ADICIONAR
              </button>
            </div>
            <footer>
              <button disabled={busy || data.hydrationTotalMl <= 0} onClick={onUndo}>
                Desfazer último
              </button>
              <small>Meta diária: {waterTarget > 0 ? `${number(waterTarget)} ml` : "a definir"}</small>
            </footer>
            {focus?.includes("water") && (
              <p className="ev-subtle">Acompanhe a água que você bebe ao longo do dia.</p>
            )}
          </section>
          <section className="ev-home-evolution">
            <header>
              <div>
                <span>EVOLUÇÃO</span>
                <h2>Peso</h2>
              </div>
              <button onClick={() => onNavigate("evolution")}>30 dias ↓</button>
            </header>
            <div className="ev-home-weight-history">
              {data.weightLogs.length ? (
                [...data.weightLogs]
                  .slice(0, 6)
                  .reverse()
                  .map((log) => (
                    <span key={log.id}>
                      <b>{number(log.weightKg)}</b>
                      <i style={{ height: `${28 + Math.min(72, log.weightKg)}%` }} />
                      <small>
                        {new Date(`${log.day}T12:00:00`).toLocaleDateString("pt-BR", {
                        day: "numeric",
                        month: "short",
                        })}
                      </small>
                    </span>
                  ))
              ) : (
                <p>Seus registros de peso aparecerão aqui.</p>
              )}
            </div>
          </section>
          <section className="ev-home-consistency">
            <header>
              <div>
                <span>CONSISTÊNCIA</span>
                <h2>Este mês</h2>
              </div>
              <button onClick={() => onNavigate("workouts")}>Ver treinos →</button>
            </header>
            <strong>
              {data.workoutsThisMonth}
              <small> treinos concluídos</small>
            </strong>
            <p>Meta mensal: {number(profile.goals.workoutsPerMonth)} sessões</p>
          </section>
          <section className="ev-card ev-launch-offer">
            <div>
              <h2>Oferta de lançamento</h2>
              <p>{launchOffer.months} meses de Plus por {planPrice(launchOffer.price)} no total. Pagamentos em breve.</p>
            </div>
            <WindowLink href="/planos" className="ev-button ev-button-secondary">
              Ver planos <ArrowRight size={16} aria-hidden="true" />
            </WindowLink>
          </section>
          {routineFooter}
        </div>
      </details>
      <style>{homeStyles}</style>
    </div>
  );
}

function DumbbellIcon() {
  return (
    <span className="ev-home-dumbbell">
      <Dumbbell size={20} />
    </span>
  );
}

const homeStyles = `
.ev-home-original{display:grid;gap:18px;max-width:1020px;margin:0 auto}.ev-home-section-head>div>span,.ev-home-evolution header>div>span,.ev-home-consistency header>div>span{font-size:10px;letter-spacing:.16em;color:#a7c94b;font-weight:700}.ev-home-weight,.ev-home-hydration,.ev-home-workout,.ev-home-evolution,.ev-home-consistency{border:1px solid #29322a;border-radius:16px;background:#121713;padding:20px}.ev-home-card-head,.ev-home-goal,.ev-home-section-head,.ev-home-hydration header,.ev-home-workout header,.ev-home-evolution header,.ev-home-consistency header{display:flex;align-items:center;justify-content:space-between}.ev-home-label,.ev-home-hydration-title small{display:block;font-size:10px;letter-spacing:.14em;color:#929d91;font-weight:700}.ev-home-weight-value{display:block;font-size:38px;margin-top:8px;letter-spacing:-.05em}.ev-home-weight-value small{font-size:14px;color:#929d91}.ev-home-trend{display:flex;align-items:center;gap:5px;color:#ffbd63;font-size:12px}.ev-home-trend.positive{color:#c3f05d}.ev-home-goal{margin:16px 0 7px;justify-content:flex-start;gap:8px;color:#a0aaa0;font-size:12px}.ev-home-goal b{color:#f1f4ee}.ev-home-goal-percent{margin-left:auto;color:#c3f05d}.ev-home-progress{height:7px;border-radius:9px;background:#273029;overflow:hidden}.ev-home-progress>span{display:block;height:100%;border-radius:inherit;background:#b8f23d}.ev-home-weight>button,.ev-home-section-head>button,.ev-home-evolution header>button,.ev-home-consistency header>button,.ev-home-consistency footer>button{border:0;background:none;color:#c1f259;font-size:11px;cursor:pointer}.ev-home-weight>button{padding:13px 0 0}.ev-home-section{display:grid;gap:12px}.ev-home-section-head h2,.ev-home-evolution h2,.ev-home-consistency h2{margin:4px 0 0;font-size:18px}.ev-home-nutrition{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ev-home-nutrition article{display:grid;gap:8px;padding:15px;border:1px solid #29322a;border-radius:14px;background:#121713}.ev-home-nutrition article>span,.ev-home-hydration-title>span{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#252e1d;color:#c1f259}.ev-home-nutrition small{font-size:9px;letter-spacing:.13em;color:#9aa499}.ev-home-nutrition strong{font-size:21px}.ev-home-nutrition strong i{font-size:12px;font-style:normal;color:#899389;font-weight:500}.ev-home-hydration header{margin-bottom:14px}.ev-home-hydration-title{display:flex;align-items:center;gap:10px}.ev-home-hydration-title h3{margin:4px 0 0;font-size:23px}.ev-home-hydration header>b{font-size:18px;color:#c1f259}.ev-home-water-shortcuts{display:flex;gap:9px;margin:15px 0}.ev-home-water-shortcuts button{padding:9px 14px;border:1px solid #354033;border-radius:9px;background:#1b231b;color:#d8e0d5;font-size:11px;cursor:pointer}.ev-home-hydration label{display:block;margin:7px 0;color:#a4aea3;font-size:10px}.ev-home-custom{display:flex;align-items:center;gap:8px}.ev-home-custom input{min-width:0;flex:1;height:38px;padding:0 11px;border:1px solid #303a31;border-radius:8px;background:#0f1410;color:#f4f6f2}.ev-home-custom>span{margin-left:-30px;color:#8c958c;font-size:10px}.ev-home-custom button,.ev-home-workout>button{display:flex;align-items:center;justify-content:center;gap:8px;padding:11px 14px;border:0;border-radius:9px;background:#b8f23d;color:#18200e;font-size:10px;font-weight:800;cursor:pointer}.ev-home-custom button:disabled{opacity:.45}.ev-home-hydration footer{display:flex;justify-content:space-between;align-items:center;margin-top:12px}.ev-home-hydration footer button{border:0;background:none;color:#a4aea3;font-size:10px;cursor:pointer}.ev-home-hydration footer small{font-size:10px;color:#838e83}.ev-home-workout header h2{margin:6px 0 0;font-size:20px}.ev-home-dumbbell{display:grid;place-items:center;width:40px;height:40px;background:#242d1c;color:#c1f259;border-radius:12px}.ev-home-workout-meta{display:flex;gap:18px;margin:12px 0 16px;color:#a2aca2;font-size:11px}.ev-home-workout-meta span{display:flex;align-items:center;gap:6px}.ev-home-workout>button{width:100%}.ev-home-evolution header{margin-bottom:14px}.ev-home-weight-history{height:130px;display:flex;align-items:end;justify-content:center;gap:22px;border-bottom:1px solid #29322a}.ev-home-weight-history>span{display:flex;align-items:center;flex-direction:column;gap:6px;min-width:35px}.ev-home-weight-history b{font-size:10px}.ev-home-weight-history i{display:block;width:20px;min-height:12px;max-height:88px;border-radius:5px 5px 0 0;background:linear-gradient(#b8f23d,#638a27)}.ev-home-weight-history small{font-size:9px;color:#899389;white-space:nowrap}.ev-home-weight-history p{margin:auto;color:#879287;font-size:11px}.ev-home-consistency>strong{display:block;margin:17px 0 4px;font-size:32px}.ev-home-consistency>strong small{font-size:12px;color:#9aa499;font-weight:500}.ev-home-consistency p{margin:0;color:#899389;font-size:11px}@media(min-width:760px){.ev-home-original{grid-template-columns:1fr 1fr}.ev-home-section{grid-column:1/-1}.ev-home-weight,.ev-home-hydration,.ev-home-workout,.ev-home-evolution,.ev-home-consistency{min-height:200px}.ev-home-weight-history{height:105px}}@media(max-width:430px){.ev-home-weight,.ev-home-hydration,.ev-home-workout,.ev-home-evolution,.ev-home-consistency{padding:16px}.ev-home-nutrition{gap:8px}.ev-home-nutrition article{padding:12px}.ev-home-nutrition strong{font-size:17px}.ev-home-water-shortcuts{gap:6px}.ev-home-water-shortcuts button{padding:9px 10px}.ev-home-custom button{font-size:9px;padding:10px}}
`;
