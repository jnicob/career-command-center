import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Check,
  CheckSquare,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  evidenceQueryOptions,
  opportunityDetailQueryOptions,
  opportunityListQueryOptions,
} from "../api/queries";
import type { OpportunitySummary, StageCode, StageDefinition } from "../api/schemas";
import { STAGE_PLAYBOOKS, TECHNICAL_DRILLS } from "../data/interviewContent";
import { useLocale } from "../i18n/LocaleContext";
import { StageBadge } from "./StageBadge";

export interface InterviewPrepViewProps {
  readonly stageByCode: ReadonlyMap<StageCode, StageDefinition>;
  readonly focusedOpportunityId: string | null;
}

function buildMockPrompt(opp: OpportunitySummary, locale: "en" | "es"): string {
  if (locale === "es") {
    return [
      `Usa la skill run-interview-practice para ejecutar un simulacro de entrevista en ESPAÑOL (nivel Senior, 25 minutos).`,
      `Empresa: ${opp.company}`,
      `Rol: ${opp.role}`,
      `Fase actual: ${opp.stage}`,
      `Enfoque técnico: ${opp.profileFocus || "fullstack"}`,
      opp.companySummary ? `Resumen de empresa: ${opp.companySummary}` : "",
      `Hazme exactamente UNA pregunta cada vez, profundiza con follow-ups realistas y dame el scorecard de debrief al finalizar.`,
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    `Use the run-interview-practice skill to run a mock interview in ENGLISH (Senior level, 25 minutes).`,
    `Company: ${opp.company}`,
    `Role: ${opp.role}`,
    `Current stage: ${opp.stage}`,
    `Profile focus: ${opp.profileFocus || "fullstack"}`,
    opp.companySummary ? `Company summary: ${opp.companySummary}` : "",
    `Ask me exactly ONE question at a time, probe with realistic follow-ups, and deliver the competency scorecard debrief at the end.`,
  ]
    .filter(Boolean)
    .join("\n");
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InterviewPrepView({
  stageByCode,
  focusedOpportunityId,
}: InterviewPrepViewProps) {
  const { locale, t } = useLocale();
  const [copiedOppId, setCopiedOppId] = useState<string | null>(null);
  const [selectedStack, setSelectedStack] = useState<string>("all");
  const [checkedDrills, setCheckedDrills] = useState<Record<string, boolean>>({});
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [starSearch, setStarSearch] = useState("");
  const [starTech, setStarTech] = useState("");
  const [activePlaybookId, setActivePlaybookId] =
    useState<(typeof STAGE_PLAYBOOKS)[number]["id"]>("recruiter");

  const activeListQuery = useQuery(
    opportunityListQueryOptions({
      limit: 500,
      groups: ["active"],
      sortBy: "last_activity_at",
      sortDir: "desc",
    }),
  );

  const focusedDetailQuery = useQuery({
    ...opportunityDetailQueryOptions(focusedOpportunityId ?? ""),
    enabled: Boolean(focusedOpportunityId),
  });

  const evidenceQuery = useQuery(evidenceQueryOptions({ q: starSearch, tech: starTech }));
  const evidenceData = evidenceQuery.data;

  const baseActive = activeListQuery.data?.items ?? [];
  const focusedDetail = focusedDetailQuery.data;
  const activeOpportunities: readonly OpportunitySummary[] =
    focusedDetail && !baseActive.some((item) => item.id === focusedDetail.id)
      ? [focusedDetail, ...baseActive]
      : baseActive;

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleCopyPrompt = async (opp: OpportunitySummary) => {
    const prompt = buildMockPrompt(opp, locale);
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // Ignore clipboard failures in restricted test environments.
    }
    setCopiedOppId(opp.id);
    window.setTimeout(() => setCopiedOppId(null), 1800);
  };

  const stacks = Array.from(new Set(TECHNICAL_DRILLS.map((d) => d.stack)));
  const visibleDrills =
    selectedStack === "all"
      ? TECHNICAL_DRILLS
      : TECHNICAL_DRILLS.filter((d) => d.stack === selectedStack);

  const activePlaybook =
    STAGE_PLAYBOOKS.find((p) => p.id === activePlaybookId) ?? STAGE_PLAYBOOKS[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{t("prepHeading")}</h2>
        <p className="mt-0.5 text-xs text-slate-600">{t("prepSubtitle")}</p>
      </div>

      {/* Active Processes Practice (FR-08) */}
      <section aria-labelledby="prep-active-heading" className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Sparkles aria-hidden="true" className="h-4 w-4 text-sky-700" />
          <h3 id="prep-active-heading" className="text-sm font-bold text-slate-900">
            {t("prepActiveHeading")} ({activeOpportunities.length})
          </h3>
        </div>

        {activeOpportunities.length === 0 ? (
          <p className="mt-3 text-xs text-slate-600">{t("prepNoActive")}</p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {activeOpportunities.map((opp) => {
              const stageDef = stageByCode.get(opp.stage);
              const isFocused = opp.id === focusedOpportunityId;
              return (
                <li
                  key={opp.id}
                  className={[
                    "rounded-lg border p-3.5",
                    isFocused ? "border-sky-700 bg-sky-50/40 ring-1 ring-sky-700" : "border-slate-200 bg-slate-50/50",
                  ].join(" ")}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{opp.company}</p>
                      <p className="text-xs text-slate-600">{opp.role}</p>
                    </div>
                    {stageDef && <StageBadge stage={stageDef} locale={locale} />}
                  </div>
                  {opp.nextAction && (
                    <p className="mt-2 text-xs text-slate-700">
                      <strong>{t("colNextAction")}:</strong> {opp.nextAction}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-600">
                      {opp.profileFocus || "fullstack"} · CV: {opp.cvVariant || "—"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyPrompt(opp)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-800"
                    >
                      {copiedOppId === opp.id ? (
                        <Check aria-hidden="true" className="h-3.5 w-3.5" />
                      ) : (
                        <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedOppId === opp.id ? t("prepCopiedPrompt") : t("prepCopyPrompt")}
                      </span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Technical Drills + Countdown Timer (FR-08) */}
      <section aria-labelledby="prep-drills-heading" className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckSquare aria-hidden="true" className="h-4 w-4 text-emerald-700" />
            <h3 id="prep-drills-heading" className="text-sm font-bold text-slate-900">
              {t("prepDrillsHeading")}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
            <Timer aria-hidden="true" className="h-4 w-4 text-sky-700" />
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {formatSeconds(timerSeconds)}
            </span>
            {[15, 30, 45].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(mins * 60);
                }}
                className="cursor-pointer rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                {mins}m
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTimerRunning((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 rounded bg-sky-700 px-2 py-0.5 text-xs font-semibold text-white hover:bg-sky-800"
            >
              {timerRunning ? (
                <Pause aria-hidden="true" className="h-3 w-3" />
              ) : (
                <Play aria-hidden="true" className="h-3 w-3" />
              )}
              <span>{timerRunning ? t("prepTimerPause") : t("prepTimerStart")}</span>
            </button>
            <button
              type="button"
              aria-label={t("prepTimerReset")}
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(25 * 60);
              }}
              className="cursor-pointer rounded border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw aria-hidden="true" className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={selectedStack === "all"}
            onClick={() => setSelectedStack("all")}
            className={[
              "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-semibold",
              selectedStack === "all"
                ? "border-sky-700 bg-sky-700 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
            ].join(" ")}
          >
            {t("prepAllTechs")}
          </button>
          {stacks.map((stack) => (
            <button
              key={stack}
              type="button"
              aria-pressed={selectedStack === stack}
              onClick={() => setSelectedStack(stack)}
              className={[
                "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                selectedStack === stack
                  ? "border-sky-700 bg-sky-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              {stack}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {visibleDrills.map((drill) => (
            <article key={drill.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">{drill.title[locale]}</h4>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                  {drill.stack}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-700">{drill.prompt[locale]}</p>
              <ul className="mt-3 space-y-1.5">
                {drill.checklist[locale].map((step, idx) => {
                  const key = `${drill.id}-${idx}`;
                  return (
                    <li key={key} className="flex items-start gap-2 text-xs text-slate-800">
                      <input
                        id={key}
                        type="checkbox"
                        checked={Boolean(checkedDrills[key])}
                        onChange={() =>
                          setCheckedDrills((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="mt-0.5 cursor-pointer accent-sky-700"
                      />
                      <label htmlFor={key} className="cursor-pointer">
                        {step}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Bilingual STAR Story Bank (FR-09) */}
      <section aria-labelledby="prep-star-heading" className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 id="prep-star-heading" className="text-sm font-bold text-slate-900">
          {t("prepStarHeading")}
        </h3>

        <div className="mt-3 space-y-2.5">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              aria-label={t("prepStarHeading")}
              value={starSearch}
              onChange={(e) => setStarSearch(e.target.value)}
              placeholder={t("prepStarSearch")}
              className="w-full rounded-lg border border-slate-300 py-1.5 pr-3 pl-9 text-sm text-slate-900"
            />
          </div>

          {evidenceData && evidenceData.availableTechnologies.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={starTech === ""}
                onClick={() => setStarTech("")}
                className={[
                  "cursor-pointer rounded-full border px-2 py-0.5 text-xs font-semibold",
                  starTech === ""
                    ? "border-sky-700 bg-sky-700 text-white"
                    : "border-slate-300 bg-white text-slate-700",
                ].join(" ")}
              >
                {t("prepAllTechs")}
              </button>
              {evidenceData.availableTechnologies.slice(0, 16).map((tech) => (
                <button
                  key={tech}
                  type="button"
                  aria-pressed={starTech === tech}
                  onClick={() => setStarTech((prev) => (prev === tech ? "" : tech))}
                  className={[
                    "cursor-pointer rounded-full border px-2 py-0.5 text-xs font-semibold",
                    starTech === tech
                      ? "border-sky-700 bg-sky-700 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                  ].join(" ")}
                >
                  {tech}
                </button>
              ))}
            </div>
          )}
        </div>

        {evidenceData && evidenceData.items.length === 0 && (
          <p className="mt-4 text-xs text-slate-600">{t("prepStarEmpty")}</p>
        )}

        {evidenceData && evidenceData.items.length > 0 && (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {evidenceData.items.map((claim) => {
              const star = locale === "es" ? (claim.starEs ?? claim.starEn) : (claim.starEn ?? claim.starEs);
              return (
                <li key={claim.id} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
                  {star ? (
                    <>
                      <p className="text-slate-900">
                        <strong className="text-sky-800">{t("starSituation")}:</strong> {star.situation}
                      </p>
                      <p className="text-slate-900">
                        <strong className="text-indigo-800">{t("starTask")}:</strong> {star.task}
                      </p>
                      <p className="text-slate-900">
                        <strong className="text-slate-800">{t("starAction")}:</strong> {star.action}
                      </p>
                      <p className="text-emerald-900">
                        <strong>{t("starResult")}:</strong> {star.result}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-slate-900">
                        <strong className="text-sky-800">{t("starSituation")} / {t("starAction")}:</strong>{" "}
                        {claim.claim}
                      </p>
                      <p className="text-slate-600">
                        <strong className="text-indigo-800">{t("starTask")}:</strong>{" "}
                        {claim.notes || t("starTaskPending")}
                      </p>
                      {claim.result && (
                        <p className="text-emerald-900">
                          <strong>{t("starResult")}:</strong> {claim.result}
                        </p>
                      )}
                    </>
                  )}
                  {claim.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {claim.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Stage-Specific Playbooks (FR-10) */}
      <section aria-labelledby="prep-playbooks-heading" className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <BookOpen aria-hidden="true" className="h-4 w-4 text-indigo-700" />
          <h3 id="prep-playbooks-heading" className="text-sm font-bold text-slate-900">
            {t("prepPlaybooksHeading")}
          </h3>
        </div>

        <div role="tablist" aria-label={t("prepPlaybooksHeading")} className="mt-3 flex flex-wrap gap-1.5">
          {STAGE_PLAYBOOKS.map((playbook) => (
            <button
              key={playbook.id}
              type="button"
              role="tab"
              aria-selected={activePlaybookId === playbook.id}
              onClick={() => setActivePlaybookId(playbook.id)}
              className={[
                "cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150",
                activePlaybookId === playbook.id
                  ? "border-indigo-700 bg-indigo-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              {playbook.title[locale]}
            </button>
          ))}
        </div>

        {activePlaybook && (
          <div role="tabpanel" className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <h4 className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                {t("prepChecklistLabel")}
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-800">
                {activePlaybook.checklist[locale].map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-4">
              <h4 className="text-xs font-bold tracking-wide text-indigo-900 uppercase">
                {t("prepQuestionsLabel")}
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-800">
                {activePlaybook.smartQuestions[locale].map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
