import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart3,
  Bot,
  Check,
  Copy,
  Mail,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import { pipelineInsightsQueryOptions } from "../api/queries";
import type { StageCode, StageDefinition } from "../api/schemas";
import { useLocale } from "../i18n/LocaleContext";
import { StageBadge } from "./StageBadge";

export interface InsightsViewProps {
  readonly stageByCode: ReadonlyMap<StageCode, StageDefinition>;
  readonly onOpenDetail: (opportunityId: string) => void;
}

function buildAssistantPrompts(locale: "en" | "es") {
  if (locale === "es") {
    return [
      {
        id: "email-sync",
        icon: Mail,
        prompt: [
          "Usa la skill `career-assistant-sync` contra mi instancia local de Career Command Center en `http://127.0.0.1:8000`.",
          "1. Lee mis candidaturas actuales vía `GET http://127.0.0.1:8000/api/opportunities?limit=500` y `GET http://127.0.0.1:8000/api/insights`.",
          "2. Busca en mi Gmail correos de los últimos 14 días relacionados con procesos de selección (confirmaciones, rechazos, invitaciones a entrevista o pausas).",
          "3. Muéstrame primero una tabla con los cambios propuestos (empresa, estado actual -> nuevo estado, comentario, evidencia del correo) y NO ejecutes ningún POST/PATCH hasta mi confirmación explícita.",
          "4. Tras mi OK, aplica cada cambio usando `PATCH /api/opportunities/{id}/stage` con `source: \"assistant_sync\"` o `POST /api/opportunities`.",
        ].join("\n"),
      },
      {
        id: "add-offer",
        icon: PlusCircle,
        prompt: [
          "Usa la skill `career-assistant-sync` contra `http://127.0.0.1:8000`.",
          "Voy a pegarte la URL o descripción de una oferta de empleo. Comprueba si ya existe en `GET /api/opportunities`, evalúa encaje contra `GET /api/evidence`, propón `profile_focus`, `cv_variant` y resumen, y tras mi OK créala vía `POST /api/opportunities` con `source: \"assistant_sync\"`.",
          "",
          "Oferta a evaluar: [PEGA AQUÍ LA URL O TEXTO]",
        ].join("\n"),
      },
      {
        id: "draft-qa",
        icon: Sparkles,
        prompt: [
          "Usa la skill `career-assistant-sync` contra `http://127.0.0.1:8000`.",
          "Consulta `GET /api/qa` y `GET /api/evidence` para redactar respuestas coherentes (sin inventar experiencia) para estas preguntas de formulario de candidatura. Tras mi aprobación, guárdalas en la oferta correspondiente vía `POST /api/opportunities/{id}/qa`.",
          "",
          "Empresa / Rol: [EMPRESA - ROL]",
          "Preguntas del formulario: [PEGA AQUÍ LAS PREGUNTAS]",
        ].join("\n"),
      },
    ] as const;
  }

  return [
    {
      id: "email-sync",
      icon: Mail,
      prompt: [
        "Use the `career-assistant-sync` skill against my local Career Command Center API at `http://127.0.0.1:8000`.",
        "1. Fetch current applications via `GET http://127.0.0.1:8000/api/opportunities?limit=500` and `GET http://127.0.0.1:8000/api/insights`.",
        "2. Search my Gmail for job-application emails from the last 14 days (confirmations, rejections, interview invites, or pauses).",
        "3. Show me a proposal table first (company, current stage -> proposed stage, comment, email evidence) and do NOT execute any POST/PATCH until I explicitly approve.",
        "4. After my OK, apply approved changes via `PATCH /api/opportunities/{id}/stage` with `source: \"assistant_sync\"` or `POST /api/opportunities`.",
      ].join("\n"),
    },
    {
      id: "add-offer",
      icon: PlusCircle,
      prompt: [
        "Use the `career-assistant-sync` skill against `http://127.0.0.1:8000`.",
        "I will paste a job posting URL or description. Check for duplicates via `GET /api/opportunities`, evaluate fit against `GET /api/evidence`, propose `profile_focus`, `cv_variant`, and summary, and after my approval create it via `POST /api/opportunities` with `source: \"assistant_sync\"`.",
        "",
        "Posting to evaluate: [PASTE URL OR TEXT HERE]",
      ].join("\n"),
    },
    {
      id: "draft-qa",
      icon: Sparkles,
      prompt: [
        "Use the `career-assistant-sync` skill against `http://127.0.0.1:8000`.",
        "Read `GET /api/qa` and `GET /api/evidence` to draft consistent, evidence-backed answers (never inventing unverified experience) for these screening questions. After my approval, save them via `POST /api/opportunities/{id}/qa`.",
        "",
        "Company / Role: [COMPANY - ROLE]",
        "Form questions: [PASTE QUESTIONS HERE]",
      ].join("\n"),
    },
  ] as const;
}

export function InsightsView({ stageByCode, onOpenDetail }: InsightsViewProps) {
  const { locale, t } = useLocale();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const insightsQuery = useQuery(pipelineInsightsQueryOptions());
  const data = insightsQuery.data;

  const prompts = buildAssistantPrompts(locale);

  const handleCopyPrompt = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard permission denials in restricted environments.
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const reasonLabel = (code: string): string => {
    if (code === "overdue_reminder") return t("reasonOverdue");
    if (code === "active_needs_attention") return t("reasonActiveAttention");
    if (code === "stale_waiting") return t("reasonStaleWaiting");
    return t("reasonUpcoming");
  };

  const promptMeta = {
    "email-sync": { title: t("promptEmailSyncTitle"), desc: t("promptEmailSyncDesc") },
    "add-offer": { title: t("promptAddOfferTitle"), desc: t("promptAddOfferDesc") },
    "draft-qa": { title: t("promptDraftQaTitle"), desc: t("promptDraftQaDesc") },
  } as const;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{t("insightsTitle")}</h2>
        <p className="mt-0.5 text-xs text-slate-600">{t("insightsSubtitle")}</p>
      </div>

      {/* External AI Assistant Prompts */}
      <section aria-labelledby="assistant-prompts-heading" className="rounded-xl border border-sky-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Bot aria-hidden="true" className="h-4 w-4 text-sky-700" />
          <h3 id="assistant-prompts-heading" className="text-sm font-bold text-slate-900">
            {t("assistantPromptsHeading")}
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-600">{t("assistantPromptsHint")}</p>

        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {prompts.map((item) => {
            const Icon = item.icon;
            const meta = promptMeta[item.id];
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Icon aria-hidden="true" className="h-4 w-4 text-sky-700" />
                    <span>{meta.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{meta.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt(item.id, item.prompt)}
                  className="mt-3 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                >
                  {isCopied ? (
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>{isCopied ? t("copiedPromptButton") : t("copyPromptButton")}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {insightsQuery.isPending && (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          {t("loadingLabel")}
        </p>
      )}

      {data && (
        <>
          {/* Follow-Up Priorities + Actionable Data Gaps */}
          <div className="grid gap-4 lg:grid-cols-3">
            <section
              aria-labelledby="priorities-heading"
              className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2"
            >
              <h3 id="priorities-heading" className="text-sm font-bold text-slate-900">
                {t("prioritiesHeading")} ({data.followUpPriorities.length})
              </h3>
              {data.followUpPriorities.length === 0 ? (
                <p className="mt-3 text-xs text-slate-600">{t("prioritiesEmpty")}</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {data.followUpPriorities.map((item) => {
                    const stageDef = stageByCode.get(item.stage);
                    const isUrgent =
                      item.reasonCode === "overdue_reminder" ||
                      item.reasonCode === "active_needs_attention";
                    return (
                      <li key={item.opportunityId}>
                        <button
                          type="button"
                          onClick={() => onOpenDetail(item.opportunityId)}
                          className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-sky-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">
                              {item.company}{" "}
                              <span className="font-normal text-slate-600">· {item.role}</span>
                            </p>
                            {item.nextAction && (
                              <p className="mt-0.5 text-xs text-slate-700">{item.nextAction}</p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {stageDef && <StageBadge stage={stageDef} locale={locale} />}
                            <span
                              className={[
                                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                isUrgent
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-900",
                              ].join(" ")}
                            >
                              {reasonLabel(item.reasonCode)}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section
              aria-labelledby="data-gaps-heading"
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle aria-hidden="true" className="h-4 w-4 text-amber-700" />
                <h3 id="data-gaps-heading" className="text-sm font-bold text-slate-900">
                  {t("dataGapsHeading")}
                </h3>
              </div>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="text-slate-700">{t("gapMissingUrls")}</dt>
                  <dd className="font-bold text-slate-900 tabular-nums">
                    {data.dataGaps.missingUrlActiveOrSaved}
                  </dd>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="text-slate-700">{t("gapMissingNextAction")}</dt>
                  <dd className="font-bold text-slate-900 tabular-nums">
                    {data.dataGaps.activeMissingNextAction}
                  </dd>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="text-slate-700">{t("gapTotalQa")}</dt>
                  <dd className="font-bold text-slate-900 tabular-nums">
                    {data.dataGaps.totalQaEntries}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Conversion Tables */}
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <BarChart3 aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">{t("conversionFocusHeading")}</h3>
              </div>
              <table className="mt-3 w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-1.5">{t("filterFocusLabel")}</th>
                    <th className="py-1.5 text-right">{t("kpiTotal")}</th>
                    <th className="py-1.5 text-right">{t("colInterviews")}</th>
                    <th className="py-1.5 text-right">{t("colResponseRate")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.focusBreakdown.map((row) => (
                    <tr key={row.focus}>
                      <td className="py-1.5 font-medium text-slate-900">{row.focus}</td>
                      <td className="py-1.5 text-right tabular-nums text-slate-700">{row.total}</td>
                      <td className="py-1.5 text-right tabular-nums text-slate-700">
                        {row.interviewsReached}
                      </td>
                      <td className="py-1.5 text-right font-semibold tabular-nums text-emerald-800">
                        {row.responseRatePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <BarChart3 aria-hidden="true" className="h-4 w-4 text-sky-700" />
                <h3 className="text-sm font-bold text-slate-900">{t("conversionCvHeading")}</h3>
              </div>
              <table className="mt-3 w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-1.5">{t("fieldCvVariant")}</th>
                    <th className="py-1.5 text-right">{t("kpiTotal")}</th>
                    <th className="py-1.5 text-right">{t("colInterviews")}</th>
                    <th className="py-1.5 text-right">{t("colResponseRate")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.cvVariantBreakdown.map((row) => (
                    <tr key={row.cvVariant}>
                      <td className="py-1.5 font-medium text-slate-900">{row.cvVariant}</td>
                      <td className="py-1.5 text-right tabular-nums text-slate-700">{row.total}</td>
                      <td className="py-1.5 text-right tabular-nums text-slate-700">
                        {row.interviewsReached}
                      </td>
                      <td className="py-1.5 text-right font-semibold tabular-nums text-sky-800">
                        {row.responseRatePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>

          {/* Rejection Patterns & Learnings */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">{t("rejectionsHeading")}</h3>
            {data.rejectionPatterns.length === 0 && data.recentLearnings.length === 0 ? (
              <p className="mt-2 text-xs text-slate-600">{t("rejectionsEmpty")}</p>
            ) : (
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                <ul className="space-y-1.5 text-xs">
                  {data.rejectionPatterns.map((p) => (
                    <li
                      key={p.reason}
                      className="flex items-center justify-between rounded-lg bg-rose-50/70 px-3 py-2 text-rose-900"
                    >
                      <span>{p.reason}</span>
                      <span className="font-bold tabular-nums">{p.count}</span>
                    </li>
                  ))}
                </ul>
                <ul className="space-y-1.5 text-xs">
                  {data.recentLearnings.map((item) => (
                    <li
                      key={`${item.opportunityId}-${item.learning}`}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                    >
                      <p className="font-semibold text-slate-900">{item.company}</p>
                      <p className="mt-0.5 text-slate-700">{item.learning}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
