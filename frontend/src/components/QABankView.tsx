import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Search } from "lucide-react";
import { useState } from "react";

import { qaBankQueryOptions } from "../api/queries";
import { useLocale } from "../i18n/LocaleContext";

export function QABankView() {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const qaQuery = useQuery(qaBankQueryOptions({ q: search, tag: selectedTag }));
  const data = qaQuery.data;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Ignore clipboard permission denials in non-secure environments.
    }
  };

  return (
    <section aria-labelledby="qa-bank-heading" className="space-y-4">
      <div>
        <h2 id="qa-bank-heading" className="text-lg font-bold text-slate-900">
          {t("qaBankTitle")}
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">{t("qaBankSubtitle")}</p>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            aria-label={t("qaBankTitle")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("qaSearchPlaceholder")}
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
          />
        </div>

        {data && data.availableTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={selectedTag === ""}
              onClick={() => setSelectedTag("")}
              className={[
                "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                selectedTag === ""
                  ? "border-sky-700 bg-sky-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              {t("qaAllTags")}
            </button>
            {data.availableTags.map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={selectedTag === tag}
                onClick={() => setSelectedTag((prev) => (prev === tag ? "" : tag))}
                className={[
                  "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                  selectedTag === tag
                    ? "border-sky-700 bg-sky-700 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                ].join(" ")}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {qaQuery.isPending && (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          {t("loadingLabel")}
        </p>
      )}

      {data && data.items.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          {t("qaEmpty")}
        </p>
      )}

      {data && data.items.length > 0 && (
        <ul className="space-y-3">
          {data.items.map((item, idx) => {
            const key = `${item.opportunityId}-${idx}`;
            return (
              <li key={key} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.question}</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {item.company} · {item.role}
                      {item.askedAt ? ` · ${item.askedAt}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(key, item.answer)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    {copiedKey === key ? (
                      <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === key ? t("copiedAnswer") : t("copyAnswer")}</span>
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{item.answer}</p>
                {item.tags.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-900"
                      >
                        #{tag}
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
  );
}
