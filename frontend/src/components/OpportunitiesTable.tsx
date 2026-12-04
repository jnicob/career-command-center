import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ClockAlert,
  ExternalLink,
  Globe,
  GraduationCap,
  SlidersHorizontal,
} from "lucide-react";

import type { SortDirection, SortField } from "../api/client";
import type { OpportunitySummary, StageCode, StageDefinition } from "../api/schemas";
import { useLocale } from "../i18n/LocaleContext";
import { StageBadge } from "./StageBadge";

function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function resolveOpportunityLink(
  opp: OpportunitySummary,
): { href: string; kind: "posting" | "company" } | null {
  if (isSafeHttpUrl(opp.officialUrl)) {
    return { href: opp.officialUrl, kind: "posting" };
  }
  const sourceFallback = opp.sourceUrls.find((url) => isSafeHttpUrl(url));
  if (sourceFallback) {
    return { href: sourceFallback, kind: "posting" };
  }
  if (isSafeHttpUrl(opp.companyUrl)) {
    return { href: opp.companyUrl, kind: "company" };
  }
  return null;
}

export interface OpportunitiesTableProps {
  readonly opportunities: readonly OpportunitySummary[];
  readonly stageByCode: ReadonlyMap<StageCode, StageDefinition>;
  readonly sortBy: SortField;
  readonly sortDir: SortDirection;
  readonly onSortChange: (field: SortField) => void;
  readonly onOpenStageModal: (opportunity: OpportunitySummary) => void;
  readonly onOpenDetail: (opportunityId: string) => void;
  readonly onOpenPractice?: (opportunityId: string) => void;
  readonly onMarkOneGhosted?: (opportunityId: string) => void;
}

export function OpportunitiesTable({
  opportunities,
  stageByCode,
  sortBy,
  sortDir,
  onSortChange,
  onOpenStageModal,
  onOpenDetail,
  onOpenPractice,
  onMarkOneGhosted,
}: OpportunitiesTableProps) {
  const { locale, t } = useLocale();

  const renderSortHeader = (field: SortField, label: string, alignRight = false) => {
    const isActive = sortBy === field;
    const ariaSort: "ascending" | "descending" | "none" = isActive
      ? sortDir === "asc"
        ? "ascending"
        : "descending"
      : "none";

    return (
      <th
        scope="col"
        aria-sort={ariaSort}
        className={[
          "border-b border-slate-200 px-4 py-3",
          alignRight ? "text-right" : "text-left",
        ].join(" ")}
      >
        <button
          type="button"
          onClick={() => onSortChange(field)}
          className={[
            "inline-flex cursor-pointer items-center gap-1 font-semibold uppercase tracking-wide transition-colors duration-150 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none",
            alignRight ? "flex-row-reverse" : "",
            isActive ? "text-sky-900" : "text-slate-700",
          ].join(" ")}
        >
          <span>{label}</span>
          {isActive ? (
            sortDir === "asc" ? (
              <ArrowUp aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-sky-700" />
            ) : (
              <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-sky-700" />
            )
          ) : (
            <ArrowUpDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          )}
        </button>
      </th>
    );
  };

  if (opportunities.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-base font-semibold text-slate-900">{t("emptyTitle")}</p>
        <p className="mt-1 text-sm text-slate-600">{t("emptyBody")}</p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="opportunities-table-heading"
      className="opportunities-table-wrapper rounded-xl border border-slate-200 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
    >
      <table className="opportunities-table text-left text-sm">
        <caption className="sr-only">{t("opportunitiesCaption")}</caption>
        <thead className="bg-slate-100 text-xs font-semibold tracking-wide text-slate-700 uppercase">
          <tr>
            {renderSortHeader("company", t("colCompanyRole"))}
            {renderSortHeader("stage", t("colStage"))}
            <th scope="col" className="border-b border-slate-200 px-4 py-3">
              {t("colFocusLocation")}
            </th>
            {renderSortHeader("last_activity_at", t("colActivity"))}
            {renderSortHeader("next_action_due", t("colNextAction"))}
            {renderSortHeader("score", t("colScore"), true)}
            <th scope="col" className="border-b border-slate-200 px-4 py-3 text-right">
              {t("colActions")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {opportunities.map((opp) => {
            const stageDef = stageByCode.get(opp.stage);
            const resolvedLink = resolveOpportunityLink(opp);
            const activityLabel =
              opp.daysSinceActivity === 0
                ? t("todayLabel")
                : `${opp.daysSinceActivity}${t("daysAgo")}`;

            return (
              <tr
                key={opp.id}
                className="transition-colors duration-150 hover:bg-sky-50/50 motion-reduce:transition-none"
              >
                <th
                  scope="row"
                  className="bg-white px-4 py-3.5 text-left font-normal align-top"
                >
                  <div className="flex items-start gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(opp.id)}
                        className="cursor-pointer text-left font-semibold text-slate-900 hover:text-sky-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                      >
                        {opp.company}
                      </button>
                      <p className="mt-0.5 text-xs text-slate-600">{opp.role}</p>
                    </div>
                    {resolvedLink && (
                      <a
                        href={resolvedLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${
                          resolvedLink.kind === "posting"
                            ? t("openPosting")
                            : t("openCompanyPage")
                        }: ${opp.company}`}
                        className="mt-0.5 shrink-0 rounded p-1 text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                      >
                        {resolvedLink.kind === "posting" ? (
                          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <Globe aria-hidden="true" className="h-3.5 w-3.5" />
                        )}
                      </a>
                    )}
                  </div>
                </th>

                <td data-label={t("colStage")} className="px-4 py-3.5 align-top">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {stageDef ? (
                      <StageBadge stage={stageDef} locale={locale} />
                    ) : (
                      <span className="text-xs font-medium text-slate-700">{opp.stage}</span>
                    )}
                    {opp.isStale && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        <ClockAlert aria-hidden="true" className="h-3 w-3 shrink-0" />
                        <span>{t("staleBadge")}</span>
                      </span>
                    )}
                  </div>
                </td>

                <td data-label={t("colFocusLocation")} className="px-4 py-3.5 align-top">
                  <p className="text-xs font-medium text-slate-800">
                    {opp.profileFocus || "—"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {opp.location || "—"}
                  </p>
                </td>

                <td data-label={t("colActivity")} className="px-4 py-3.5 align-top whitespace-nowrap">
                  <p className="text-xs font-medium text-slate-800">{opp.lastActivityAt}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{activityLabel}</p>
                </td>

                <td data-label={t("colNextAction")} className="max-w-xs px-4 py-3.5 align-top">
                  {opp.nextAction ? (
                    <div>
                      <p className="text-xs text-slate-800">{opp.nextAction}</p>
                      {opp.nextActionDue && (
                        <p className="mt-0.5 text-xs font-medium text-sky-800">
                          {opp.nextActionDue}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">{t("noNextAction")}</span>
                  )}
                </td>

                <td
                  data-label={t("colScore")}
                  className="px-4 py-3.5 text-right align-top whitespace-nowrap"
                >
                  {opp.score?.total !== null && opp.score?.total !== undefined ? (
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-900">
                      {opp.score.total}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">{t("noScore")}</span>
                  )}
                </td>

                <td
                  data-label={t("colActions")}
                  className="px-4 py-3.5 text-right align-top whitespace-nowrap"
                >
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenStageModal(opp)}
                      aria-label={`${t("stageModalTitle")}: ${opp.company}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
                    >
                      <SlidersHorizontal aria-hidden="true" className="h-3 w-3" />
                      <span>{t("changeStageAction")}</span>
                    </button>
                    {opp.stageGroup === "active" && onOpenPractice && (
                      <button
                        type="button"
                        onClick={() => onOpenPractice(opp.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-900 transition-colors duration-150 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
                      >
                        <GraduationCap aria-hidden="true" className="h-3 w-3" />
                        <span>{t("practiceAction")}</span>
                      </button>
                    )}
                    {opp.isStale && onMarkOneGhosted && (
                      <button
                        type="button"
                        onClick={() => onMarkOneGhosted(opp.id)}
                        className="cursor-pointer rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900 transition-colors duration-150 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
                      >
                        {t("markOneGhosted")}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
