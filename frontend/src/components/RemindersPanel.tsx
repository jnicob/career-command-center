import { Bell, CalendarClock } from "lucide-react";

import type { ReminderItem } from "../api/schemas";
import { useLocale } from "../i18n/LocaleContext";

export interface RemindersPanelProps {
  readonly items: readonly ReminderItem[];
  readonly overdueCount: number;
  readonly onSelectCompany: (company: string) => void;
}

export function RemindersPanel({
  items,
  overdueCount,
  onSelectCompany,
}: RemindersPanelProps) {
  const { t } = useLocale();

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="reminders-panel-heading"
      className="rounded-xl border border-sky-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell aria-hidden="true" className="h-4 w-4 text-sky-700" />
          <h2
            id="reminders-panel-heading"
            className="text-xs font-semibold tracking-wide text-slate-800 uppercase"
          >
            {t("remindersHeading")} ({items.length})
          </h2>
        </div>
        {overdueCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
            <CalendarClock aria-hidden="true" className="h-3.5 w-3.5" />
            <span>
              {overdueCount} · {t("overdueBadge")}
            </span>
          </span>
        )}
      </div>

      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.slice(0, 6).map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelectCompany(item.company)}
              className={[
                "w-full cursor-pointer rounded-lg border p-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 motion-reduce:transition-none",
                item.isOverdue
                  ? "border-rose-200 bg-rose-50/60 hover:bg-rose-50"
                  : "border-slate-200 bg-slate-50/70 hover:bg-sky-50/60",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {item.company}
                </p>
                <span
                  className={[
                    "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    item.isOverdue
                      ? "bg-rose-100 text-rose-800"
                      : "bg-sky-100 text-sky-900",
                  ].join(" ")}
                >
                  {item.nextActionDue ?? t("noDueDate")}
                </span>
              </div>
              <p className="mt-1 line-clamp-1 text-xs text-slate-700">
                {item.nextAction ?? item.role}
              </p>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
