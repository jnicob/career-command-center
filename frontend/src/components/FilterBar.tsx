import { Bell, RotateCcw, Search, X } from "lucide-react";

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
  readonly hasActiveFilters: boolean;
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
  hasActiveFilters,
  onClearFilters,
}: FilterBarProps) {
  const { t } = useLocale();

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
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
              id="opportunity-search"
              type="search"
              value={searchInput}
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && searchInput) {
                  onSearchChange("");
                }
              }}
              placeholder={t("searchPlaceholder")}
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-8 pl-8 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
            />
            {searchInput && (
              <button
                type="button"
                aria-label={t("clearSearch")}
                onClick={() => onSearchChange("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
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

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{t("clearFilters")}</span>
          </button>
        )}
      </div>
    </div>
  );
}
