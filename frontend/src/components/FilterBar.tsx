import { Bell, RotateCcw, Search, X } from "lucide-react";
import { useRef } from "react";

import { useLocale } from "../i18n/LocaleContext";

export interface FilterBarProps {
  readonly searchInput: string;
  readonly onSearchChange: (value: string) => void;
  readonly profileFocus: string;
  readonly availableFocuses: readonly string[];
  readonly onProfileFocusChange: (value: string) => void;
  readonly source: string;
  readonly availableSources: readonly string[];
  readonly onSourceChange: (value: string) => void;
  readonly hasReminder: boolean;
  readonly reminderCount: number;
  readonly onToggleReminder: () => void;
  readonly dateFrom: string;
  readonly dateTo: string;
  readonly onDateFromChange: (value: string) => void;
  readonly onDateToChange: (value: string) => void;
  readonly activeFilterSummaries: readonly string[];
  readonly onClearFilters: () => void;
}

export function FilterBar({
  searchInput,
  onSearchChange,
  profileFocus,
  availableFocuses,
  onProfileFocusChange,
  source,
  availableSources,
  onSourceChange,
  hasReminder,
  reminderCount,
  onToggleReminder,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  activeFilterSummaries,
  onClearFilters,
}: FilterBarProps) {
  const { t } = useLocale();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const activeFilterCount = activeFilterSummaries.length;
  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-44 flex-1">
          <label
            htmlFor="opportunity-search"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("searchLabel")}
          </label>
          <div className="relative mt-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              ref={searchInputRef}
              id="opportunity-search"
              type="text"
              role="searchbox"
              inputMode="search"
              value={searchInput}
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && searchInput) {
                  onSearchChange("");
                }
              }}
              placeholder={t("searchPlaceholder")}
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-8 pl-8 text-sm text-slate-900 placeholder:text-slate-500 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
            />
            {searchInput && (
              <button
                type="button"
                aria-label={t("clearSearch")}
                onClick={() => {
                  onSearchChange("");
                  searchInputRef.current?.focus();
                }}
                className="absolute top-1/2 right-1 -translate-y-1/2 cursor-pointer rounded p-1.25 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-profile-focus"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("filterFocusLabel")}
          </label>
          <select
            id="filter-profile-focus"
            value={profileFocus}
            onChange={(event) => onProfileFocusChange(event.target.value)}
            className="mt-1 cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
          >
            <option value="">{t("filterAllFocuses")}</option>
            {availableFocuses.map((focus) => (
              <option key={focus} value={focus}>
                {focus}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-source"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("filterSourceLabel")}
          </label>
          <select
            id="filter-source"
            value={source}
            onChange={(event) => onSourceChange(event.target.value)}
            className="mt-1 cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
          >
            <option value="">{t("filterAllSources")}</option>
            {availableSources.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-date-from"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("filterDateFrom")}
          </label>
          <input
            id="filter-date-from"
            type="date"
            value={dateFrom}
            onChange={(event) => onDateFromChange(event.target.value)}
            className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
          />
        </div>

        <div>
          <label
            htmlFor="filter-date-to"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("filterDateTo")}
          </label>
          <input
            id="filter-date-to"
            type="date"
            value={dateTo}
            onChange={(event) => onDateToChange(event.target.value)}
            className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
          />
        </div>

        <button
          type="button"
          aria-pressed={hasReminder}
          onClick={onToggleReminder}
          className={[
            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none",
            hasReminder
              ? "border-sky-700 bg-sky-700 text-white"
              : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
          ].join(" ")}
        >
          <Bell aria-hidden="true" className="h-4 w-4" />
          <span>{t("filterRemindersOnly")}</span>
          <span
            className={[
              "rounded-full px-1.5 py-0.25 text-xs tabular-nums",
              hasReminder ? "bg-sky-800 text-white" : "bg-slate-100 text-slate-700",
            ].join(" ")}
          >
            {reminderCount}
          </span>
        </button>

        <div className="group relative shrink-0">
          <button
            type="button"
            disabled={!hasActiveFilters}
            aria-describedby="active-filters-tooltip"
            onClick={onClearFilters}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none",
              hasActiveFilters
                ? "cursor-pointer border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100"
                : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400",
            ].join(" ")}
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{t("clearFilters")}</span>
            <span
              className={[
                "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.25 text-xs tabular-nums",
                hasActiveFilters
                  ? "bg-sky-700 text-white"
                  : "bg-slate-200/80 text-slate-500",
              ].join(" ")}
            >
              {activeFilterCount}
            </span>
          </button>

          <div
            id="active-filters-tooltip"
            role="tooltip"
            className="pointer-events-none absolute right-0 bottom-full z-20 mb-2 w-64 rounded-lg bg-slate-900 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
          >
            <p className="font-semibold text-slate-100">
              {t("activeFiltersTooltipHeading")} ({activeFilterCount})
            </p>
            {hasActiveFilters ? (
              <ul className="mt-1 space-y-0.5 text-[11px] text-slate-200">
                {activeFilterSummaries.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11px] text-slate-300">{t("noActiveFilters")}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
