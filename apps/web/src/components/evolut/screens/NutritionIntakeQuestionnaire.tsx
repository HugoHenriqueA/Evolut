"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, HeartHandshake } from "lucide-react";
import type { FunctionArgs } from "convex/server";
import type { api } from "@app-mobile/backend/convex/_generated/api";
import "../evolut-polish.css";
import LocaleNumberInput from "../LocaleNumberInput";

export const diaryFocus = {
  nutrition: "Alimentação",
  water: "Hidratação",
  workouts: "Treinos",
} as const;
export type DiaryFocus = keyof typeof diaryFocus;

export type NutritionIntakeResponses = NonNullable<
  FunctionArgs<typeof api.evolut.saveIntake>["answers"]
>;
export type DiarySetup = NonNullable<NutritionIntakeResponses["setup"]>;
type SetupChoices = Required<NonNullable<DiarySetup["choices"]>>;
type ChoiceKey = keyof SetupChoices;

const choiceOptions: Record<ChoiceKey, Record<string, string>> = {
  goal: {
    weightLoss: "Emagrecer",
    muscleGain: "Ganhar massa muscular",
    maintainWeight: "Manter o peso",
    fitness: "Melhorar o condicionamento físico",
    healthyHabits: "Criar hábitos mais saudáveis",
  },
  focus: diaryFocus,
  accessibility: {
    limitedMobility: "Tenho mobilidade reduzida",
    wheelchair: "Uso cadeira de rodas",
    walkingAid: "Uso bengala, andador ou outro apoio",
    seated: "Prefiro exercícios sentados",
    lowImpact: "Prefiro movimentos com pouco impacto",
    stepByStep: "Prefiro instruções em etapas",
  },
  movement: {
    home: "Em casa, com pouco equipamento",
    gym: "Na academia",
    outdoors: "Ao ar livre",
    adaptations: "Com adaptações para me movimentar",
    starting: "Ainda estou começando",
  },
  meals: {
    home: "Cozinho em casa",
    quick: "Prefiro preparos rápidos",
    outside: "Costumo comer fora",
    batch: "Preparo marmitas para a semana",
    family: "Cozinho para mais pessoas",
  },
  budget: {
    economic: "Priorizar ingredientes acessíveis",
    pantry: "Aproveitar o que já tenho em casa",
    seasonal: "Escolher ingredientes da estação",
    flexible: "Tenho flexibilidade no orçamento",
  },
};

export function readIntakeChoices(
  answers?: Partial<NutritionIntakeResponses> | null,
): SetupChoices {
  const setup = answers?.setup;
  return {
    ...(setup?.choices ?? {
      focus: { selected: answers?.focus ?? [], other: "" },
      accessibility: {
        selected: setup?.accessNotes ? ["other"] : [],
        other: setup?.accessNotes ?? "",
      },
      movement: { selected: setup?.movement ? [setup.movement] : [], other: "" },
      meals: { selected: setup?.meals ? [setup.meals] : [], other: "" },
      budget: { selected: setup?.budget ? [setup.budget] : [], other: "" },
    }),
    goal: setup?.choices?.goal ?? { selected: [], other: "" },
  };
}

export const emptyDiarySetup: DiarySetup = {
  status: "skipped",
  budget: "",
  meals: "",
  movement: "",
  accessNotes: "",
};

export type NutritionIntakeQuestionnaireProps = {
  initialResponses?: Partial<NutritionIntakeResponses>;
  onSave: (
    responses: NutritionIntakeResponses,
    weights?: { weightKg?: number; goalWeightKg?: number },
  ) => void;
  onSkip: (weights?: { weightKg?: number; goalWeightKg?: number }) => void;
  onClear?: () => void;
  busy?: boolean;
  firstVisit?: boolean;
  error?: string;
};

const preferenceOptions = [
  "Sem preferência",
  "Onívora (consumo carnes)",
  "Carnívora",
  "Vegetariana",
  "Vegana",
  "Pescetariana",
  "Halal",
  "Kosher",
  "Outra",
];
const restrictionOptions = [
  "Lactose",
  "Glúten",
  "Amendoim",
  "Oleaginosas",
  "Ovos",
  "Soja",
  "Frutos do mar",
  "Outra",
];
const allergyOptions = [
  "Amendoim",
  "Oleaginosas",
  "Leite",
  "Ovos",
  "Peixe",
  "Crustáceos",
  "Soja",
  "Trigo",
  "Outra",
];
const conditionOptions = [
  "Diabetes",
  "Pressão alta",
  "Condição renal",
  "Doença celíaca",
  "Condição digestiva",
  "Condição cardíaca",
  "Condição respiratória",
  "Outra",
];

export const emptyIntakeResponses: NutritionIntakeResponses = {
  preferences: [],
  restrictions: [],
  allergies: [],
  healthConditions: [],
  otherPreference: "",
  otherRestriction: "",
  otherAllergy: "",
  otherCondition: "",
};

const stages = [
  {
    title: "O que você quer acompanhar?",
    hint: "Escolha seus objetivos e os atalhos que quer ver no início.",
  },
  {
    title: "Rotina e acessibilidade",
    hint: "Escolha o que ajuda você a usar o Evolut Fit no dia a dia.",
  },
  {
    title: "Como você se alimenta?",
    hint: "Vamos guardar suas preferências, intolerâncias e alergias separadamente.",
  },
  {
    title: "Rotina e orçamento",
    hint: "Conte o que funciona para o seu tempo, bolso e jeito de preparar as refeições.",
  },
];

export default function NutritionIntakeQuestionnaire({
  initialResponses,
  onSave,
  onSkip,
  onClear,
  busy = false,
  firstVisit = false,
  error,
}: NutritionIntakeQuestionnaireProps) {
  const [responses, setResponses] = useState<NutritionIntakeResponses>(() => ({
    ...emptyIntakeResponses,
    ...initialResponses,
  }));
  const [choices, setChoices] = useState(() => readIntakeChoices(initialResponses));
  const [healthDisclosure, setHealthDisclosure] = useState<DiarySetup["healthDisclosure"]>(() => {
    if (initialResponses?.setup?.healthDisclosure) return initialResponses.setup.healthDisclosure;
    const previousConditions = initialResponses?.healthConditions ?? [];
    if (previousConditions.some((condition) => condition !== "Prefiro não informar")) return "yes";
    return previousConditions.includes("Prefiro não informar") ? "private" : undefined;
  });
  const [accessibilityDisclosure, setAccessibilityDisclosure] = useState<
    DiarySetup["accessibilityDisclosure"]
  >(() => {
    if (initialResponses?.setup?.accessibilityDisclosure)
      return initialResponses.setup.accessibilityDisclosure;
    const selected = readIntakeChoices(initialResponses).accessibility.selected;
    if (selected.includes("undisclosed")) return "private";
    return selected.length ? "yes" : undefined;
  });
  const [step, setStep] = useState(0);
  const [sensitiveConsent, setSensitiveConsent] = useState(false);
  const [weight, setWeight] = useState("");
  const [goalWeight, setGoalWeight] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const setup = responses.setup ?? emptyDiarySetup;
  const lastStep = step === stages.length - 1;
  const needsSensitiveConsent =
    healthDisclosure === "yes" ||
    accessibilityDisclosure === "yes" ||
    [...responses.allergies, ...responses.restrictions].some(
      (value) => value !== "Nenhuma" && value !== "Prefiro não informar",
    );
  const enteredWeights = () => ({
    ...(weight ? { weightKg: Number(weight) } : {}),
    ...(goalWeight ? { goalWeightKg: Number(goalWeight) } : {}),
  });

  function goToStep(nextStep: number) {
    setStep(nextStep);
    requestAnimationFrame(() => title.current?.focus());
  }

  function updateChoice(key: ChoiceKey, value: SetupChoices[ChoiceKey]) {
    setChoices((previous) => ({ ...previous, [key]: value }));
  }

  const toggle = (
    key: "preferences" | "restrictions" | "allergies" | "healthConditions",
    option: string,
  ) => {
    setResponses((previous) => {
      const values = previous[key];
      const exclusive = ["Sem preferência", "Nenhuma", "Prefiro não informar"];
      if (exclusive.includes(option)) {
        return { ...previous, [key]: values.includes(option) ? [] : [option] };
      }
      const diets = [
        "Onívora (consumo carnes)",
        "Carnívora",
        "Vegetariana",
        "Vegana",
        "Pescetariana",
      ];
      const next = values.includes(option)
        ? values.filter((value) => value !== option)
        : [
            ...values.filter(
              (value) =>
                !exclusive.includes(value) &&
                !(key === "preferences" && diets.includes(option) && diets.includes(value)),
            ),
            option,
          ];
      return { ...previous, [key]: next };
    });
  };

  const setOther = (
    key: "otherPreference" | "otherRestriction" | "otherAllergy" | "otherCondition",
    value: string,
  ) => {
    setResponses((previous) => ({ ...previous, [key]: value }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (!lastStep) {
      goToStep(step + 1);
      return;
    }
    if (needsSensitiveConsent && !sensitiveConsent) return;
    const savedChoices = { ...choices };
    for (const key of Object.keys(choices) as ChoiceKey[]) {
      const choice = choices[key];
      savedChoices[key] = {
        ...choice,
        other: choice.selected.includes("other") ? choice.other.trim() : "",
      };
    }
    if (accessibilityDisclosure !== "yes") {
      savedChoices.accessibility = { selected: [], other: "" };
    }
    onSave(
      {
        ...responses,
        focus: savedChoices.focus.selected.filter((key): key is DiaryFocus =>
          Object.hasOwn(diaryFocus, key),
        ),
        setup: {
          ...setup,
          status: "complete",
          sensitiveConsentVersion: needsSensitiveConsent ? "1" : undefined,
          healthDisclosure,
          accessibilityDisclosure,
          choices: savedChoices,
          accessNotes: "",
          movement: "",
          meals: "",
          budget: "",
        },
        otherPreference: responses.preferences.includes("Outra")
          ? responses.otherPreference.trim()
          : "",
        otherRestriction: responses.restrictions.includes("Outra")
          ? responses.otherRestriction.trim()
          : "",
        otherAllergy: responses.allergies.includes("Outra") ? responses.otherAllergy.trim() : "",
        healthConditions:
          healthDisclosure === "yes"
            ? responses.healthConditions.filter((condition) => condition !== "Prefiro não informar")
            : [],
        otherCondition:
          healthDisclosure === "yes" && responses.healthConditions.includes("Outra")
            ? responses.otherCondition.trim()
            : "",
      },
      firstVisit ? enteredWeights() : undefined,
    );
  };

  return (
    <section className="niq-card" aria-labelledby="niq-title">
      <style>{styles}</style>
      <div className="niq-heading">
        <span className="niq-icon" aria-hidden="true">
          <HeartHandshake size={20} />
        </span>
        <div>
          <div className="niq-eyebrow">
            Etapa {step + 1} de {stages.length}
          </div>
          <h2 id="niq-title" tabIndex={-1} ref={title}>
            {stages[step].title}
          </h2>
          <p>{stages[step].hint}</p>
        </div>
      </div>

      <p className="niq-notice">
        As respostas ficam na sua conta. Todas são opcionais e podem ser editadas ou apagadas. Use
        este perfil para organizar sua rotina e acompanhar as orientações dos profissionais que te
        atendem.
      </p>

      <form onSubmit={submit}>
        {step === 0 && (
          <SetupQuestion
            field="goal"
            title="Quais são seus objetivos?"
            value={choices.goal}
            onChange={(value) => updateChoice("goal", value)}
          />
        )}
        {step === 0 && firstVisit && (
          <fieldset className="niq-weight-fields">
            <legend>Seu peso e sua meta</legend>
            <p>Preencha se quiser acompanhar sua evolução desde o início.</p>
            <div>
              <label>
                Peso atual (kg)
                <LocaleNumberInput
                  min={1}
                  max={1000}
                  placeholder="Ex. 75"
                  value={weight}
                  onValueChange={setWeight}
                />
              </label>
              <label>
                Meta de peso (kg)
                <LocaleNumberInput
                  min={1}
                  max={1000}
                  placeholder="Ex. 70"
                  value={goalWeight}
                  onValueChange={setGoalWeight}
                />
              </label>
            </div>
          </fieldset>
        )}
        {step === 0 && (
          <SetupQuestion
            field="focus"
            title="O que você quer acompanhar de perto?"
            value={choices.focus}
            onChange={(value) => updateChoice("focus", value)}
          />
        )}
        {step === 2 && (
          <>
            <QuestionGroup
              title="Preferências alimentares"
              description="Onívora inclui carnes e outros alimentos. Carnívora indica uma alimentação baseada em alimentos de origem animal. Sem preferência significa que você não deseja indicar um padrão."
            >
              <ChoiceList
                group="preferences"
                values={responses.preferences}
                options={preferenceOptions}
                onToggle={toggle}
              />
              {responses.preferences.includes("Outra") && (
                <OtherField
                  label="Outra preferência"
                  value={responses.otherPreference}
                  onChange={(value) => setOther("otherPreference", value)}
                />
              )}
            </QuestionGroup>

            <QuestionGroup
              title="Restrições ou sensibilidades"
              description="Por exemplo, algo que você prefere evitar ou que causa desconforto."
            >
              <ChoiceList
                group="restrictions"
                values={responses.restrictions}
                options={[...restrictionOptions, "Nenhuma", "Prefiro não informar"]}
                onToggle={toggle}
              />
              {responses.restrictions.includes("Outra") && (
                <OtherField
                  label="Outra restrição"
                  value={responses.otherRestriction}
                  onChange={(value) => setOther("otherRestriction", value)}
                />
              )}
            </QuestionGroup>

            <QuestionGroup
              title="Alergias alimentares"
              description="Opcional. Se preferir, não informe alergias aqui."
            >
              <ChoiceList
                group="allergies"
                values={responses.allergies}
                options={[...allergyOptions, "Nenhuma", "Prefiro não informar"]}
                onToggle={toggle}
              />
              {responses.allergies.includes("Outra") && (
                <OtherField
                  label="Outra alergia"
                  value={responses.otherAllergy}
                  onChange={(value) => setOther("otherAllergy", value)}
                />
              )}
            </QuestionGroup>
          </>
        )}

        {step === 1 && (
          <>
            <QuestionGroup title="Você tem alguma condição de saúde que queira registrar?">
              {(
                [
                  ["yes", "Sim"],
                  ["no", "Não"],
                  ["private", "Prefiro não informar"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="niq-choice">
                  <input
                    type="radio"
                    name="intake-health-disclosure"
                    value={value}
                    checked={healthDisclosure === value}
                    onChange={() => setHealthDisclosure(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </QuestionGroup>
            {healthDisclosure === "yes" && (
              <QuestionGroup
                title="Quais condições você quer registrar?"
                description="Você pode marcar mais de uma opção."
              >
                <ChoiceList
                  group="healthConditions"
                  values={responses.healthConditions}
                  options={conditionOptions}
                  onToggle={toggle}
                />
                {responses.healthConditions.includes("Outra") && (
                  <OtherField
                    label="Outra condição"
                    value={responses.otherCondition}
                    onChange={(value) => setOther("otherCondition", value)}
                  />
                )}
              </QuestionGroup>
            )}
            <QuestionGroup
              title="Você precisa de algum apoio ou adaptação?"
              description="Esta informação é opcional."
            >
              {(
                [
                  ["yes", "Sim"],
                  ["no", "Não"],
                  ["private", "Prefiro não informar"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="niq-choice">
                  <input
                    type="radio"
                    name="intake-accessibility-disclosure"
                    value={value}
                    checked={accessibilityDisclosure === value}
                    onChange={() => {
                      setAccessibilityDisclosure(value);
                      if (value !== "yes")
                        updateChoice("accessibility", { selected: [], other: "" });
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </QuestionGroup>
            {accessibilityDisclosure === "yes" && (
              <SetupQuestion
                field="accessibility"
                title="Que apoios ou adaptações você usa ou prefere?"
                value={choices.accessibility}
                onChange={(value) => updateChoice("accessibility", value)}
              />
            )}
            <SetupQuestion
              field="movement"
              title="Como você prefere organizar seus treinos?"
              value={choices.movement}
              onChange={(value) => updateChoice("movement", value)}
            />
          </>
        )}

        {step === 3 && (
          <>
            <SetupQuestion
              field="meals"
              title="Como são suas refeições na maioria dos dias?"
              value={choices.meals}
              onChange={(value) => updateChoice("meals", value)}
            />
            <SetupQuestion
              field="budget"
              title="O que importa no custo das refeições?"
              value={choices.budget}
              onChange={(value) => updateChoice("budget", value)}
            />
          </>
        )}
        {lastStep && needsSensitiveConsent && (
          <fieldset className="niq-group">
            <legend>Autorização para guardar dados opcionais</legend>
            <p>
              Você pode retirar a autorização a qualquer momento apagando as respostas salvas. Saiba
              mais na{" "}
              <Link href="/privacidade" target="_blank" rel="noopener noreferrer">
                política de privacidade
              </Link>
              .
            </p>
            <label className="niq-choice">
              <input
                type="checkbox"
                checked={sensitiveConsent}
                required
                onChange={(event) => setSensitiveConsent(event.target.checked)}
              />
              <span>
                Autorizo o Evolut Fit a guardar as informações de saúde, alergias, restrições e
                acessibilidade que forneci para personalizar meu diário e minhas sugestões.
              </span>
            </label>
          </fieldset>
        )}
        {error && (
          <p role="alert" className="niq-error">
            {error}
          </p>
        )}
        <div className="niq-actions">
          {onClear && (
            <button className="niq-skip" type="button" onClick={onClear} disabled={busy}>
              Apagar respostas salvas
            </button>
          )}
          <button
            className="niq-skip"
            type="button"
            onClick={() => onSkip(firstVisit ? enteredWeights() : undefined)}
            disabled={busy}
          >
            {firstVisit ? "Pular por enquanto" : "Fechar"}
          </button>
          {step > 0 && (
            <button
              className="niq-skip"
              type="button"
              onClick={() => goToStep(step - 1)}
              disabled={busy}
            >
              Voltar
            </button>
          )}
          <button className="niq-save" type="submit" disabled={busy}>
            {busy ? "Salvando…" : lastStep ? "Salvar preferências" : "Continuar"}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </section>
  );
}

function SetupQuestion({
  field,
  title,
  value,
  onChange,
}: {
  field: ChoiceKey;
  title: string;
  value: SetupChoices[ChoiceKey];
  onChange: (value: SetupChoices[ChoiceKey]) => void;
}) {
  const options = { ...choiceOptions[field], other: "Outro", undisclosed: "Prefiro não informar" };
  function toggleOption(option: string) {
    const selected = value.selected.includes(option)
      ? value.selected.filter((item) => item !== option)
      : option === "undisclosed"
        ? ["undisclosed"]
        : [...value.selected.filter((item) => item !== "undisclosed"), option];
    onChange({ selected, other: value.other });
  }

  return (
    <QuestionGroup title={title}>
      {Object.entries(options).map(([key, label]) => (
        <Choice
          key={key}
          label={label}
          checked={value.selected.includes(key)}
          onChange={() => toggleOption(key)}
        />
      ))}
      {value.selected.includes("other") && (
        <OtherField
          label={`Especifique se quiser · ${title}`}
          value={value.other}
          onChange={(other) => onChange({ ...value, other })}
        />
      )}
    </QuestionGroup>
  );
}

type GroupKey = "preferences" | "restrictions" | "allergies" | "healthConditions";
function QuestionGroup({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="niq-question">
      <fieldset className="niq-group">
        <legend>{title}</legend>
        {description && <p>{description}</p>}
        <div className="niq-choices">{children}</div>
      </fieldset>
    </div>
  );
}

function ChoiceList({
  group,
  values,
  options,
  onToggle,
}: {
  group: GroupKey;
  values: string[];
  options: string[];
  onToggle: (group: GroupKey, option: string) => void;
}) {
  return (
    <>
      {options.map((option) => (
        <Choice
          key={option}
          label={option === "Outra" ? "Outro" : option}
          checked={values.includes(option)}
          onChange={() => onToggle(group, option)}
        />
      ))}
    </>
  );
}

function Choice({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className={checked ? "niq-choice selected" : "niq-choice"}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

function OtherField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="niq-other">
      <span>{label}</span>
      <input
        maxLength={120}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Escreva aqui, se quiser"
      />
    </label>
  );
}

const styles = `
.niq-card{--niq-bg:#121713;--niq-line:#29332a;--niq-text:#f3f6f0;--niq-muted:#99a398;--niq-accent:#b8f23d;background:var(--niq-bg);border:1px solid var(--niq-line);border-radius:16px;padding:clamp(18px,3vw,28px);color:var(--niq-text);font:13px/1.5 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.niq-card *{box-sizing:border-box}.niq-heading{display:flex;align-items:flex-start;gap:13px}.niq-icon{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:12px;background:#20291d;color:var(--niq-accent)}.niq-eyebrow{color:var(--niq-accent);font-size:9px;font-weight:800;letter-spacing:.13em}.niq-heading h2{font-size:21px;line-height:1.2;margin:4px 0}.niq-heading p,.niq-group>p{margin:0;color:var(--niq-muted);font-size:11px}.niq-notice{border:1px solid #39452e;border-radius:10px;background:#1b2318;color:#d3ddcb;padding:12px 14px;margin:18px 0;font-size:11px}.niq-card,.niq-card form,.niq-group{width:100%;min-inline-size:0}
.niq-group{border:0;margin:0;padding:0}
.niq-question{border-top:1px solid var(--niq-line);margin-bottom:16px;padding-top:17px;min-inline-size:0}
.niq-group legend{display:block;max-inline-size:100%;padding:0;font-size:13px;font-weight:700;overflow-wrap:anywhere}
.niq-group>p{padding-top:3px}
.niq-choices{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;min-inline-size:0}
.niq-choices>label{min-inline-size:0;max-inline-size:100%}
.niq-choice input{flex:none}
.niq-choice>span,.niq-other>span{min-inline-size:0;overflow-wrap:anywhere}
.niq-other input{width:100%;min-inline-size:0}.niq-choice{position:relative;display:inline-flex;align-items:center;gap:7px;border:1px solid #344034;border-radius:999px;padding:7px 11px;color:#dce3da;font-size:11px;cursor:pointer}.niq-choice:hover,.niq-choice.selected{border-color:#718d3b;background:#1b2417;color:#d2f58a}.niq-choice input{width:14px;height:14px;margin:0;accent-color:var(--niq-accent)}.niq-other{display:flex;flex-direction:column;gap:5px;margin-top:10px;color:var(--niq-muted);font-size:10px}.niq-other input{max-width:440px;height:37px;border:1px solid #344034;border-radius:8px;background:#0e130f;color:var(--niq-text);padding:0 10px;font:inherit}.niq-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;border-top:1px solid var(--niq-line);padding-top:17px}.niq-actions button{min-height:39px;border-radius:9px;padding:0 14px;font:inherit;font-weight:700;cursor:pointer}.niq-actions button:disabled{opacity:.55;cursor:wait}.niq-skip{border:1px solid #344034;background:transparent;color:#d1d9cf}.niq-save{display:inline-flex;align-items:center;gap:8px;border:0;background:var(--niq-accent);color:#1b2510}.niq-custom-food{margin-top:18px}
@media(prefers-reduced-motion:no-preference){.ev-first-visit .niq-card{animation:niq-enter .4s ease-out both}@keyframes niq-enter{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}}
@media(max-width:560px){.niq-heading h2{font-size:18px}.niq-choices{display:grid;grid-template-columns:minmax(0,1fr)}.niq-choice{width:100%;border-radius:12px;padding:9px 11px}.niq-actions{justify-content:stretch;flex-direction:column-reverse}.niq-save{justify-content:center}.niq-actions button{width:100%}}
`;
