import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Briefcase, ClockAlert, RefreshCw } from "lucide-react";
import { useState } from "react";

import {
  opportunityListQueryOptions,
  stageCatalogQueryOptions,
} from "./api/queries";
import type { StageCode, StageDefinition } from "./api/schemas";
import { LanguageToggle } from "./components/LanguageToggle";
import { OpportunitiesTable } from "./components/OpportunitiesTable";
import { StageBadge } from "./components/StageBadge";
import { useLocale } from "./i18n/LocaleContext";

const PAGE_LIMIT = 100;

export function App() {
  const { locale, t } = useLocale();
  const [cursorHistory, setCursorHistory] = useState<readonly (string | null)[]>([null]);
  const currentCursor = cursorHistory[cursorHistory.length - 1] ?? null;

  const stagesQuery = useQuery(stageCatalogQueryOptions());
  const opportunitiesQuery = useQuery(
    opportunityListQueryOptions({ limit: PAGE_LIMIT, cursor: currentCursor }),
  );

  const stages = stagesQuery.data?.stages ?? [];
  const stageByCode = new Map<StageCode, StageDefinition>(
    stages.map((stage) => [stage.code, stage]),
  );

  const isLoading = stagesQuery.isPending || opportunitiesQuery.isPending;
  const error = stagesQuery.error ?? opportunitiesQuery.error;
  const data = opportunitiesQuery.data;

  const handleRetry = () => {
    void stagesQuery.refetch();
    void opportunitiesQuery.refetch();
  };

  const handleNextPage = () => {
    if (data?.nextCursor) {
      setCursorHistory((prev) => [...prev, data.nextCursor]);
    }
  };

  const handlePreviousPage = () => {
    setCursorHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-700 text-white">
              <Briefcase aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                {t("appTitle")}
              </h1>
              <p className="text-xs text-slate-600">{t("appSubtitle")}</p>
            </div>
          </div>

          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm font-medium text-slate-700"
          >
            {t("loadingLabel")}
          </div>
        )}

        {!isLoading && error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-300 bg-rose-50 px-5 py-4 text-rose-900"
          >
            <div className="flex items-start gap-3">
              <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
              <div>
                <p className="text-sm font-semibold">{t("errorTitle")}</p>
                <p className="mt-0.5 text-xs text-rose-800">{t("errorFallback")}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 transition-colors duration-150 hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{t("retryButton")}</span>
            </button>
          </div>
        )}

        {!isLoading && !error && data && (
          <>
            <section aria-label={t("kpiSectionLabel")} className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-600">{t("kpiTotal")}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{data.total}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-white p-4">
                <p className="text-xs font-medium text-emerald-800">{t("kpiActive")}</p>
                <p className="mt-1 text-2xl font-bold text-emerald-900">
                  {data.groupCounts.active}
                </p>
              </div>
              <div className="rounded-xl border border-sky-200 bg-white p-4">
                <p className="text-xs font-medium text-sky-800">{t("kpiWaiting")}</p>
                <p className="mt-1 text-2xl font-bold text-sky-900">
                  {data.groupCounts.waiting}
                </p>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-white p-4">
                <p className="text-xs font-medium text-indigo-800">{t("kpiPreApply")}</p>
                <p className="mt-1 text-2xl font-bold text-indigo-900">
                  {data.groupCounts.pre_apply}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-600">{t("kpiClosed")}</p>
                <p className="mt-1 text-2xl font-bold text-slate-800">
                  {data.groupCounts.closed}
                </p>
              </div>
            </section>

            <section
              aria-labelledby="stage-catalog-heading"
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="stage-catalog-heading"
                  className="text-xs font-semibold tracking-wide text-slate-700 uppercase"
                >
                  {t("stageCatalogHeading")}
                </h2>
                {data.staleCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    <ClockAlert aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>
                      {data.staleCount} · {t("staleCounter")}
                    </span>
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {stages.map((stage) => (
                  <StageBadge key={stage.code} stage={stage} locale={locale} />
                ))}
              </div>
            </section>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="opportunities-table-heading"
                  className="text-base font-bold text-slate-900"
                >
                  {t("opportunitiesHeading")}
                </h2>
                <p className="text-xs font-medium text-slate-600">
                  {t("showingRange")} {data.items.length} {t("ofTotal")} {data.total}
                </p>
              </div>

              <OpportunitiesTable
                opportunities={data.items}
                stageByCode={stageByCode}
              />

              {(cursorHistory.length > 1 || data.nextCursor !== null) && (
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handlePreviousPage}
                    disabled={cursorHistory.length <= 1}
                    className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                  >
                    {t("prevPage")}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPage}
                    disabled={data.nextCursor === null}
                    className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                  >
                    {t("nextPage")}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
