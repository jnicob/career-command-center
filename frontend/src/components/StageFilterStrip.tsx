import { ClockAlert, HelpCircle, Info } from "lucide-react";
import { useState } from "react";

import type { StageCode, StageDefinition } from "../api/schemas";
import { useLocale } from "../i18n/LocaleContext";
import { StageBadge } from "./StageBadge";

export interface StageFilterStripProps {
  readonly stages: readonly StageDefinition[];
  readonly stageCounts: Readonly<Partial<Record<StageCode, number>>>;
  readonly selectedStages: readonly StageCode[];
  readonly showAllStages: boolean;
  readonly staleCount: number;
  readonly staleOnly: boolean;
  readonly onToggleStage: (stage: StageCode) => void;
  readonly onToggleShowAll: () => void;
  readonly onToggleStaleOnly: () => void;
  readonly onBulkMarkGhosted?: () => void;
  readonly isBulkGhostedPending?: boolean;
}

export function StageFilterStrip({
  stages,
  stageCounts,
  selectedStages,
  showAllStages,
  staleCount,
  staleOnly,
  onToggleStage,
  onToggleShowAll,
  onToggleStaleOnly,
  onBulkMarkGhosted,
  isBulkGhostedPending = false,
}: StageFilterStripProps) {
  const { locale, t } = useLocale();
  const [showGuide, setShowGuide] = useState(false);
  const selectedSet = new Set(selectedStages);

  const visibleStages = showAllStages
    ? stages
    : stages.filter(
        (stage) => (stageCounts[stage.code] ?? 0) > 0 || selectedSet.has(stage.code),
      );

  const hiddenZeroCount = stages.length - visibleStages.length;

  return (
    <section
      aria-labelledby="stage-catalog-heading"
      className="rounded-xl border border-slate-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div
            tabIndex={0}
            aria-describedby="stage-filter-hint-tooltip"
            className="group relative inline-flex cursor-help items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            <h2
              id="stage-catalog-heading"
              className="text-xs font-semibold tracking-wide text-slate-700 uppercase"
            >
              {t("stageCatalogHeading")}
            </h2>
            <Info aria-hidden="true" className="h-3.5 w-3.5 text-slate-400 group-hover:text-sky-700" />
            <span
              id="stage-filter-hint-tooltip"
              role="tooltip"
              className="pointer-events-none absolute top-full left-0 z-20 mt-1.5 w-72 rounded-lg bg-slate-900 px-3 py-2 text-xs font-normal leading-relaxed text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
            >
              {t("stageGuideHint")}
            </span>
          </div>
          {(hiddenZeroCount > 0 || showAllStages) && (
            <button
              type="button"
              onClick={onToggleShowAll}
              className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
            >
              {showAllStages ? t("showPopulatedStages") : t("showAllStages")}
            </button>
          )}
          <button
            type="button"
            aria-expanded={showGuide}
            aria-controls="stage-help-guide"
            onClick={() => setShowGuide((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
          >
            <HelpCircle aria-hidden="true" className="h-3.5 w-3.5 text-sky-700" />
            <span>{t("stageGuideToggle")}</span>
          </button>
        </div>

        {staleCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={staleOnly}
              onClick={onToggleStaleOnly}
              className={[
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none",
                staleOnly
                  ? "border-amber-600 bg-amber-500 text-white"
                  : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100",
              ].join(" ")}
            >
              <ClockAlert aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                {staleCount} · {t("staleCounter")}
              </span>
            </button>
            {onBulkMarkGhosted && (
              <button
                type="button"
                disabled={isBulkGhostedPending}
                onClick={onBulkMarkGhosted}
                className="cursor-pointer rounded-md border border-amber-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-amber-900 transition-colors duration-150 hover:bg-amber-50 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none"
              >
                {t("markAllStaleGhosted")}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {visibleStages.map((stage) => {
          const count = stageCounts[stage.code] ?? 0;
          const isSelected = selectedSet.has(stage.code);
          const hint = locale === "es" ? stage.descriptionEs : stage.descriptionEn;
          return (
            <button
              key={stage.code}
              type="button"
              aria-pressed={isSelected}
              title={hint || undefined}
              onClick={() => onToggleStage(stage.code)}
              className={[
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full pr-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-1 motion-reduce:transition-none",
                isSelected
                  ? "bg-sky-700/10 ring-2 ring-sky-700"
                  : "hover:bg-slate-100",
                count === 0 && !isSelected ? "opacity-60" : "",
              ].join(" ")}
            >
              <StageBadge stage={stage} locale={locale} />
              <span
                className={[
                  "text-xs font-bold tabular-nums",
                  isSelected ? "text-sky-900" : "text-slate-700",
                ].join(" ")}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {showGuide && (
        <div
          id="stage-help-guide"
          className="mt-4 grid gap-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {stages.map((stage) => (
            <div key={stage.code} className="flex flex-col gap-1 rounded-md bg-white p-2.5 border border-slate-200/80">
              <div className="flex items-center justify-between gap-2">
                <StageBadge stage={stage} locale={locale} />
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  {stageCounts[stage.code] ?? 0}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {locale === "es" ? stage.descriptionEs : stage.descriptionEn}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
