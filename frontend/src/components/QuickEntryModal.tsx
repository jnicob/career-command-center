import { X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import type { CreateOpportunityPayload } from "../api/client";
import type { StageCode, StageDefinition } from "../api/schemas";
import { useLocale } from "../i18n/LocaleContext";

export interface QuickEntryModalProps {
  readonly stages: readonly StageDefinition[];
  readonly isPending: boolean;
  readonly errorMessage: string | null;
  readonly onClose: () => void;
  readonly onSubmit: (payload: CreateOpportunityPayload) => void;
}

export function QuickEntryModal({
  stages,
  isPending,
  errorMessage,
  onClose,
  onSubmit,
}: QuickEntryModalProps) {
  const { locale, t } = useLocale();
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [stage, setStage] = useState<StageCode>("applied");
  const [officialUrl, setOfficialUrl] = useState("");
  const [companyUrl, setCompanyUrl] = useState("");
  const [profileFocus, setProfileFocus] = useState("fullstack");
  const [cvVariant, setCvVariant] = useState("fullstack");
  const [location, setLocation] = useState("Remote");
  const [salarySourceText, setSalarySourceText] = useState("");
  const [appliedAt, setAppliedAt] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaAnswer, setQaAnswer] = useState("");
  const [qaTags, setQaTags] = useState("");
  const companyRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    companyRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPending, onClose]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!company.trim() || !role.trim()) return;

    const applicationQa =
      qaQuestion.trim() && qaAnswer.trim()
        ? [
            {
              question: qaQuestion.trim(),
              answer: qaAnswer.trim(),
              tags: qaTags
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean),
            },
          ]
        : [];

    onSubmit({
      company,
      role,
      stage,
      officialUrl,
      companyUrl,
      profileFocus,
      cvVariant,
      location,
      salarySourceText,
      appliedAt,
      privateNotes,
      applicationQa,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-entry-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-lg"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="quick-entry-title" className="text-base font-bold text-slate-900">
            {t("quickEntryTitle")}
          </h2>
          <button
            type="button"
            aria-label={t("cancelButton")}
            onClick={onClose}
            disabled={isPending}
            className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qe-company" className="block text-xs font-semibold text-slate-700">
                {t("fieldCompany")}
              </label>
              <input
                ref={companyRef}
                id="qe-company"
                name="company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
            <div>
              <label htmlFor="qe-role" className="block text-xs font-semibold text-slate-700">
                {t("fieldRole")}
              </label>
              <input
                id="qe-role"
                name="role"
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="qe-stage" className="block text-xs font-semibold text-slate-700">
                {t("fieldInitialStage")}
              </label>
              <select
                id="qe-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as StageCode)}
                className="mt-1 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              >
                {stages.map((s) => (
                  <option key={s.code} value={s.code}>
                    {locale === "es" ? s.labelEs : s.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="qe-applied-at" className="block text-xs font-semibold text-slate-700">
                {t("fieldAppliedAt")}
              </label>
              <input
                id="qe-applied-at"
                type="date"
                value={appliedAt}
                onChange={(e) => setAppliedAt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
            <div>
              <label htmlFor="qe-salary" className="block text-xs font-semibold text-slate-700">
                {t("fieldSalaryText")}
              </label>
              <input
                id="qe-salary"
                type="text"
                value={salarySourceText}
                onChange={(e) => setSalarySourceText(e.target.value)}
                placeholder="50k-60k EUR"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qe-official-url" className="block text-xs font-semibold text-slate-700">
                {t("fieldOfficialUrl")}
              </label>
              <input
                id="qe-official-url"
                type="url"
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
            <div>
              <label htmlFor="qe-company-url" className="block text-xs font-semibold text-slate-700">
                {t("fieldCompanyUrl")}
              </label>
              <input
                id="qe-company-url"
                type="url"
                value={companyUrl}
                onChange={(e) => setCompanyUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="qe-focus" className="block text-xs font-semibold text-slate-700">
                {t("filterFocusLabel")}
              </label>
              <input
                id="qe-focus"
                type="text"
                value={profileFocus}
                onChange={(e) => setProfileFocus(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
            <div>
              <label htmlFor="qe-cv" className="block text-xs font-semibold text-slate-700">
                {t("fieldCvVariant")}
              </label>
              <input
                id="qe-cv"
                type="text"
                value={cvVariant}
                onChange={(e) => setCvVariant(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
            <div>
              <label htmlFor="qe-location" className="block text-xs font-semibold text-slate-700">
                {t("fieldLocation")}
              </label>
              <input
                id="qe-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="qe-notes" className="block text-xs font-semibold text-slate-700">
              {t("fieldPrivateNotes")}
            </label>
            <textarea
              id="qe-notes"
              rows={2}
              value={privateNotes}
              onChange={(e) => setPrivateNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
            />
          </div>

          <fieldset className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <legend className="px-1 text-xs font-semibold text-slate-700">
              {t("fieldInitialQaQuestion")}
            </legend>
            <input
              type="text"
              aria-label={t("fieldInitialQaQuestion")}
              value={qaQuestion}
              onChange={(e) => setQaQuestion(e.target.value)}
              placeholder="e.g. What is your expected salary range?"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
            />
            <textarea
              rows={2}
              aria-label={t("fieldInitialQaAnswer")}
              value={qaAnswer}
              onChange={(e) => setQaAnswer(e.target.value)}
              placeholder={t("fieldInitialQaAnswer")}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
            />
            <input
              type="text"
              aria-label={t("fieldTags")}
              value={qaTags}
              onChange={(e) => setQaTags(e.target.value)}
              placeholder={t("fieldTags")}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            />
          </fieldset>

          {errorMessage && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {t("cancelButton")}
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="cursor-pointer rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
            >
              {isPending ? t("savingButton") : t("saveButton")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
