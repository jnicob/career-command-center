import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  BarChart3,
  Briefcase,
  GraduationCap,
  MessageSquareText,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";

import type { SortDirection, SortField } from "./api/client";
import {
  opportunityListQueryOptions,
  remindersQueryOptions,
  stageCatalogQueryOptions,
} from "./api/queries";
import type {
  OpportunitySummary,
  StageCode,
  StageDefinition,
  StageGroup,
} from "./api/schemas";
import { FilterBar } from "./components/FilterBar";
import { InsightsView } from "./components/InsightsView";
import { InterviewPrepView } from "./components/InterviewPrepView";
import { LanguageToggle } from "./components/LanguageToggle";
import { OpportunitiesTable } from "./components/OpportunitiesTable";
import { OpportunityDetailDrawer } from "./components/OpportunityDetailDrawer";
import { QABankView } from "./components/QABankView";
import { QuickEntryModal } from "./components/QuickEntryModal";
import { RemindersPanel } from "./components/RemindersPanel";
import { StageFilterStrip } from "./components/StageFilterStrip";
import { StageTransitionModal } from "./components/StageTransitionModal";
import {
  useCreateOpportunityMutation,
  useMarkGhostedMutation,
  useStageTransitionMutation,
} from "./hooks/useOpportunityMutations";
import { useLocale } from "./i18n/LocaleContext";

const PAGE_LIMIT = 100;

type ActiveTab = "pipeline" | "qa" | "prep" | "insights";

export function App() {
  const { locale, t } = useLocale();
  const [cursorHistory, setCursorHistory] = useState<readonly (string | null)[]>([null]);
  const [selectedStages, setSelectedStages] = useState<readonly StageCode[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<readonly StageGroup[]>([]);
  const [showAllStages, setShowAllStages] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [profileFocus, setProfileFocus] = useState("");
  const [source, setSource] = useState("");
  const [hasReminder, setHasReminder] = useState(false);
  const [staleOnly, setStaleOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("last_activity_at");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [stageModalOpportunity, setStageModalOpportunity] =
    useState<OpportunitySummary | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("pipeline");
  const [isQuickEntryOpen, setIsQuickEntryOpen] = useState(false);
  const [detailOpportunityId, setDetailOpportunityId] = useState<string | null>(null);
  const [focusedPrepOppId, setFocusedPrepOppId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const currentCursor = cursorHistory[cursorHistory.length - 1] ?? null;

  const resetPagination = () => setCursorHistory([null]);

  const stagesQuery = useQuery(stageCatalogQueryOptions());
  const remindersQuery = useQuery(remindersQueryOptions());
  const opportunitiesQuery = useQuery(
    opportunityListQueryOptions({
      limit: PAGE_LIMIT,
      cursor: currentCursor,
      stages: selectedStages,
      groups: selectedGroups,
      q: debouncedSearch,
      profileFocus,
      source,
      hasReminder,
      staleOnly,
      dateFrom,
      dateTo,
      sortBy,
      sortDir,
    }),
  );

  const stageMutation = useStageTransitionMutation(() => setStageModalOpportunity(null));
  const createMutation = useCreateOpportunityMutation(() => setIsQuickEntryOpen(false));
  const ghostedMutation = useMarkGhostedMutation();

  const stages = stagesQuery.data?.stages ?? [];
  const stageByCode = new Map<StageCode, StageDefinition>(
    stages.map((stage) => [stage.code, stage]),
  );

  const isLoading = stagesQuery.isPending || opportunitiesQuery.isPending;
  const error = stagesQuery.error ?? opportunitiesQuery.error;
  const data = opportunitiesQuery.data;

  const groupLabels: Record<StageGroup, string> = {
    active: t("kpiActive"),
    waiting: t("kpiWaiting"),
    pre_apply: t("kpiPreApply"),
    closed: t("kpiClosed"),
  };

  const activeFilterSummaries: string[] = [
    ...selectedGroups.map((group) => `${t("filterGroupLabel")}: ${groupLabels[group]}`),
    ...selectedStages.map((code) => {
      const def = stageByCode.get(code);
      const label = def ? (locale === "es" ? def.labelEs : def.labelEn) : code;
      return `${t("filterStageLabel")}: ${label}`;
    }),
    ...(searchInput.trim().length > 0
      ? [`${t("filterSearchLabel")}: "${searchInput.trim()}"`]
      : []),
    ...(profileFocus.length > 0 ? [`${t("filterFocusLabel")}: ${profileFocus}`] : []),
    ...(source.length > 0 ? [`${t("filterSourceLabel")}: ${source}`] : []),
    ...(hasReminder ? [t("filterRemindersOnly")] : []),
    ...(staleOnly ? [t("staleCounter")] : []),
    ...(dateFrom.length > 0 ? [`${t("filterDateFrom")}: ${dateFrom}`] : []),
    ...(dateTo.length > 0 ? [`${t("filterDateTo")}: ${dateTo}`] : []),
  ];

  const handleToggleStage = (stage: StageCode) => {
    resetPagination();
    setSelectedStages((prev) =>
      prev.includes(stage) ? prev.filter((item) => item !== stage) : [...prev, stage],
    );
  };

  const handleToggleGroup = (group: StageGroup) => {
    resetPagination();
    setSelectedGroups((prev) =>
      prev.includes(group) ? prev.filter((item) => item !== group) : [group],
    );
  };

  const handleClearFilters = () => {
    resetPagination();
    setSelectedStages([]);
    setSelectedGroups([]);
    setSearchInput("");
    setDebouncedSearch("");
    setProfileFocus("");
    setSource("");
    setHasReminder(false);
    setStaleOnly(false);
    setDateFrom("");
    setDateTo("");
  };

  const handleColumnSort = (field: SortField) => {
    resetPagination();
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "company" || field === "stage" || field === "next_action_due" ? "asc" : "desc");
    }
  };

  const handleRetry = () => {
    void stagesQuery.refetch();
    void opportunitiesQuery.refetch();
  };

  const handleNextPage = () => {
    if (!opportunitiesQuery.isPlaceholderData && data?.nextCursor) {
      setCursorHistory((prev) => [...prev, data.nextCursor]);
    }
  };

  const handlePreviousPage = () => {
    if (!opportunitiesQuery.isPlaceholderData) {
      setCursorHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    }
  };

  const kpiCards: readonly {
    key: "total" | StageGroup;
    label: string;
    value: number;
    border: string;
    labelColor: string;
    valueColor: string;
  }[] = data
    ? [
        {
          key: "total",
          label: t("kpiTotal"),
          value: data.unfilteredTotal,
          border: "border-slate-200",
          labelColor: "text-slate-600",
          valueColor: "text-slate-900",
        },
        {
          key: "active",
          label: t("kpiActive"),
          value: data.groupCounts.active,
          border: "border-emerald-200",
          labelColor: "text-emerald-800",
          valueColor: "text-emerald-900",
        },
        {
          key: "waiting",
          label: t("kpiWaiting"),
          value: data.groupCounts.waiting,
          border: "border-sky-200",
          labelColor: "text-sky-800",
          valueColor: "text-sky-900",
        },
        {
          key: "pre_apply",
          label: t("kpiPreApply"),
          value: data.groupCounts.pre_apply,
          border: "border-indigo-200",
          labelColor: "text-indigo-800",
          valueColor: "text-indigo-900",
        },
        {
          key: "closed",
          label: t("kpiClosed"),
          value: data.groupCounts.closed,
          border: "border-slate-200",
          labelColor: "text-slate-600",
          valueColor: "text-slate-800",
        },
      ]
    : [];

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

          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label="Main navigation" className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                aria-current={activeTab === "pipeline" ? "page" : undefined}
                onClick={() => setActiveTab("pipeline")}
                className={[
                  "cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150",
                  activeTab === "pipeline"
                    ? "bg-white text-sky-900 shadow-xs"
                    : "text-slate-700 hover:text-slate-900",
                ].join(" ")}
              >
                {t("navPipeline")}
              </button>
              <button
                type="button"
                aria-current={activeTab === "qa" ? "page" : undefined}
                onClick={() => setActiveTab("qa")}
                className={[
                  "inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150",
                  activeTab === "qa"
                    ? "bg-white text-sky-900 shadow-xs"
                    : "text-slate-700 hover:text-slate-900",
                ].join(" ")}
              >
                <MessageSquareText aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{t("navQaBank")}</span>
              </button>
              <button
                type="button"
                aria-current={activeTab === "prep" ? "page" : undefined}
                onClick={() => setActiveTab("prep")}
                className={[
                  "inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150",
                  activeTab === "prep"
                    ? "bg-white text-sky-900 shadow-xs"
                    : "text-slate-700 hover:text-slate-900",
                ].join(" ")}
              >
                <GraduationCap aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{t("navInterviewPrep")}</span>
              </button>
              <button
                type="button"
                aria-current={activeTab === "insights" ? "page" : undefined}
                onClick={() => setActiveTab("insights")}
                className={[
                  "inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150",
                  activeTab === "insights"
                    ? "bg-white text-sky-900 shadow-xs"
                    : "text-slate-700 hover:text-slate-900",
                ].join(" ")}
              >
                <BarChart3 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{t("navInsights")}</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={() => {
                createMutation.reset();
                setIsQuickEntryOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-1"
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{t("newOpportunityButton")}</span>
            </button>

            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {activeTab === "qa" && <QABankView />}

        {activeTab === "prep" && (
          <InterviewPrepView
            stageByCode={stageByCode}
            focusedOpportunityId={focusedPrepOppId}
          />
        )}

        {activeTab === "insights" && (
          <InsightsView
            stageByCode={stageByCode}
            onOpenDetail={(opportunityId) => setDetailOpportunityId(opportunityId)}
          />
        )}

        {activeTab === "pipeline" && isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm font-medium text-slate-700"
          >
            {t("loadingLabel")}
          </div>
        )}

        {activeTab === "pipeline" && !isLoading && error && (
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

        {activeTab === "pipeline" && !isLoading && !error && data && (
          <>
            <section
              aria-label={t("kpiSectionLabel")}
              className="grid grid-cols-2 gap-3 sm:grid-cols-5"
            >
              {kpiCards.map((card) => {
                const isSelected =
                  card.key === "total"
                    ? selectedGroups.length === 0 && selectedStages.length === 0
                    : selectedGroups.includes(card.key);
                return (
                  <button
                    key={card.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (card.key === "total") {
                        resetPagination();
                        setSelectedGroups([]);
                        setSelectedStages([]);
                      } else {
                        handleToggleGroup(card.key);
                      }
                    }}
                    className={[
                      "cursor-pointer rounded-xl border bg-white p-4 text-left transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none",
                      isSelected ? "border-sky-700 ring-1 ring-sky-700" : card.border,
                    ].join(" ")}
                  >
                    <p className={`text-xs font-medium ${card.labelColor}`}>{card.label}</p>
                    <p className={`mt-1 text-2xl font-bold tabular-nums ${card.valueColor}`}>
                      {card.value}
                    </p>
                  </button>
                );
              })}
            </section>

            <StageFilterStrip
              stages={stages}
              stageCounts={data.stageCounts}
              selectedStages={selectedStages}
              showAllStages={showAllStages}
              staleCount={data.staleCount}
              staleOnly={staleOnly}
              onToggleStage={handleToggleStage}
              onToggleShowAll={() => setShowAllStages((prev) => !prev)}
              onToggleStaleOnly={() => {
                resetPagination();
                setStaleOnly((prev) => !prev);
              }}
              isBulkGhostedPending={ghostedMutation.isPending}
              onBulkMarkGhosted={() => {
                if (window.confirm(t("confirmBulkGhosted"))) {
                  ghostedMutation.mutate({ applyAll: true });
                }
              }}
            />

            {remindersQuery.data && remindersQuery.data.items.length > 0 && (
              <RemindersPanel
                items={remindersQuery.data.items}
                overdueCount={remindersQuery.data.overdueCount}
                onSelectCompany={(company) => {
                  resetPagination();
                  setSearchInput(company);
                  setDebouncedSearch(company);
                }}
              />
            )}

            <FilterBar
              searchInput={searchInput}
              onSearchChange={(value) => {
                resetPagination();
                setSearchInput(value);
              }}
              profileFocus={profileFocus}
              availableFocuses={data.availableFocuses}
              onProfileFocusChange={(value) => {
                resetPagination();
                setProfileFocus(value);
              }}
              source={source}
              availableSources={data.availableSources}
              onSourceChange={(value) => {
                resetPagination();
                setSource(value);
              }}
              hasReminder={hasReminder}
              reminderCount={data.reminderCount}
              onToggleReminder={() => {
                resetPagination();
                setHasReminder((prev) => !prev);
              }}
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateFromChange={(value) => {
                resetPagination();
                setDateFrom(value);
              }}
              onDateToChange={(value) => {
                resetPagination();
                setDateTo(value);
              }}
              activeFilterSummaries={activeFilterSummaries}
              onClearFilters={handleClearFilters}
            />

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2
                    id="opportunities-table-heading"
                    className="text-base font-bold text-slate-900"
                  >
                    {t("opportunitiesHeading")}
                  </h2>
                  <p
                    role="status"
                    aria-live="polite"
                    className="text-xs font-medium text-slate-600"
                  >
                    {t("showingRange")} {data.items.length} {t("ofTotal")} {data.total}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="sort-by-select" className="text-xs font-semibold text-slate-700">
                    {t("sortByLabel")}
                  </label>
                  <select
                    id="sort-by-select"
                    value={sortBy}
                    onChange={(event) => {
                      resetPagination();
                      setSortBy(event.target.value as SortField);
                    }}
                    className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
                  >
                    <option value="last_activity_at">{t("sortFieldLastActivity")}</option>
                    <option value="company">{t("sortFieldCompany")}</option>
                    <option value="stage">{t("sortFieldStage")}</option>
                    <option value="score">{t("sortFieldScore")}</option>
                    <option value="applied_at">{t("sortFieldAppliedAt")}</option>
                    <option value="next_action_due">{t("sortFieldNextActionDue")}</option>
                  </select>
                  <button
                    type="button"
                    aria-label={sortDir === "asc" ? t("sortDirAsc") : t("sortDirDesc")}
                    onClick={() => {
                      resetPagination();
                      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
                  >
                    {sortDir === "asc" ? (
                      <ArrowUpNarrowWide aria-hidden="true" className="h-3.5 w-3.5 text-sky-700" />
                    ) : (
                      <ArrowDownWideNarrow aria-hidden="true" className="h-3.5 w-3.5 text-sky-700" />
                    )}
                    <span>{sortDir === "asc" ? "ASC" : "DESC"}</span>
                  </button>
                </div>
              </div>

              <OpportunitiesTable
                opportunities={data.items}
                stageByCode={stageByCode}
                sortBy={sortBy}
                sortDir={sortDir}
                onSortChange={handleColumnSort}
                onOpenDetail={(opportunityId) => setDetailOpportunityId(opportunityId)}
                onOpenPractice={(opportunityId) => {
                  setFocusedPrepOppId(opportunityId);
                  setActiveTab("prep");
                }}
                onOpenStageModal={(opp) => {
                  stageMutation.reset();
                  setStageModalOpportunity(opp);
                }}
                onMarkOneGhosted={(opportunityId) =>
                  ghostedMutation.mutate({ opportunityIds: [opportunityId] })
                }
              />

              {(cursorHistory.length > 1 || data.nextCursor !== null) && (
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handlePreviousPage}
                    disabled={cursorHistory.length <= 1 || opportunitiesQuery.isPlaceholderData}
                    className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                  >
                    {t("prevPage")}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPage}
                    disabled={data.nextCursor === null || opportunitiesQuery.isPlaceholderData}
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

      {stageModalOpportunity && (
        <StageTransitionModal
          opportunity={stageModalOpportunity}
          stages={stages}
          isPending={stageMutation.isPending}
          errorMessage={stageMutation.error?.message ?? null}
          onClose={() => setStageModalOpportunity(null)}
          onSubmit={(payload) => stageMutation.mutate(payload)}
        />
      )}

      {isQuickEntryOpen && (
        <QuickEntryModal
          stages={stages}
          isPending={createMutation.isPending}
          errorMessage={createMutation.error?.message ?? null}
          onClose={() => setIsQuickEntryOpen(false)}
          onSubmit={(payload) => createMutation.mutate(payload)}
        />
      )}

      {detailOpportunityId && (
        <OpportunityDetailDrawer
          opportunityId={detailOpportunityId}
          stageByCode={stageByCode}
          onClose={() => setDetailOpportunityId(null)}
          onOpenStageModal={(opp) => {
            stageMutation.reset();
            setStageModalOpportunity(opp);
          }}
        />
      )}
    </div>
  );
}
