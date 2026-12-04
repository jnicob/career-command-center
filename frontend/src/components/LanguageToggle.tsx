import { Languages } from "lucide-react";

import { useLocale } from "../i18n/LocaleContext";
import type { Locale } from "../i18n/messages";

const LOCALE_OPTIONS: readonly { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "es", label: "ES" },
];

export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale();

  return (
    <div
      role="group"
      aria-label={t("languageSwitcherLabel")}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
    >
      <Languages
        aria-hidden="true"
        className="ml-1.5 h-4 w-4 shrink-0 text-slate-600"
      />
      {LOCALE_OPTIONS.map((option) => {
        const isActive = locale === option.code;
        return (
          <button
            key={option.code}
            type="button"
            aria-pressed={isActive}
            onClick={() => setLocale(option.code)}
            className={[
              "cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-1",
              isActive
                ? "bg-sky-700 text-white"
                : "text-slate-700 hover:bg-white hover:text-slate-900",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
