import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Plus, Trash2, X } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import { updateOpportunity } from "../api/client";
import {
  opportunityDetailQueryOptions,
  opportunityKeys,
  qaKeys,
  reminderKeys,
} from "../api/queries";
import type {
  ApplicationQAEntry,
  OpportunitySummary,
  StageCode,
  StageDefinition,
} from "../api/schemas";
import { useLocale } from "../i18n/LocaleContext";
import { StageBadge } from "./StageBadge";

export interface OpportunityDetailDrawerProps {
  readonly opportunityId: string;
  readonly stageByCode: ReadonlyMap<StageCode, StageDefinition>;
  readonly onClose: () => void;
  readonly onOpenStageModal: (opportunity: OpportunitySummary) => void;
}

export function OpportunityDetailDrawer({
  opportunityId,
  stageByCode,
  onClose,
  onOpenStageModal,
}: OpportunityDetailDrawerProps) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const detailQuery = useQuery(opportunityDetailQueryOptions(opportunityId));
  const detail = detailQuery.data;

  const [officialUrl, setOfficialUrl] = useState("");
  const [companyUrl, setCompanyUrl] = useState("");
  const [companySummary, setCompanySummary] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [newQuestion, setNewQuestion] = useState("");
  const [newAnswer, setNewAnswer] = useState("");
  const [newTags, setNewTags] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (detail) {
      setOfficialUrl(detail.officialUrl ?? "");
      setCompanyUrl(detail.companyUrl ?? "");
      setCompanySummary(detail.companySummary ?? "");
      setPrivateNotes(detail.privateNotes ?? "");
    }
  }, [detail]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const updateMutation = useMutation({
    mutationFn: updateOpportunity,
    onSuccess: async (updated) => {
      queryClient.setQueryData(opportunityKeys.detail(updated.id), updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: qaKeys.all }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
      ]);
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 2000);
    },
  });

  const handleSaveDetails = (event: FormEvent) => {
    event.preventDefault();
    updateMutation.mutate({
      opportunityId,
      officialUrl: officialUrl.trim() || null,
      companyUrl: companyUrl.trim() || null,
      companySummary: companySummary.trim() || null,
      privateNotes: privateNotes.trim() || null,
    });
  };

  const handleAddQa = (event: FormEvent) => {
    event.preventDefault();
    if (!detail || !newQuestion.trim() || !newAnswer.trim()) return;
    const entry: ApplicationQAEntry = {
      question: newQuestion.trim(),
      answer: newAnswer.trim(),
      tags: newTags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      askedAt: new Date().toISOString().slice(0, 10),
    };
    updateMutation.mutate(
      {
        opportunityId,
        applicationQa: [...detail.applicationQa, entry],
      },
      {
        onSuccess: () => {
          setNewQuestion("");
          setNewAnswer("");
          setNewTags("");
        },
      },
    );
  };

  const handleDeleteQa = (index: number) => {
    if (!detail) return;
    const nextQa = detail.applicationQa.filter((_, idx) => idx !== index);
    updateMutation.mutate({ opportunityId, applicationQa: nextQa });
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      // Ignore clipboard permission denials in non-secure test environments.
    }
  };

  const stageDef = detail ? stageByCode.get(detail.stage) : undefined;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/40"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-drawer-title"
        className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <h2 id="detail-drawer-title" className="text-lg font-bold text-slate-900">
              {detail ? detail.company : t("detailSheetTitle")}
            </h2>
            {detail && (
              <p className="mt-0.5 text-sm text-slate-600">{detail.role}</p>
            )}
            {detail && stageDef && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StageBadge stage={stageDef} locale={locale} />
                <button
                  type="button"
                  onClick={() => onOpenStageModal(detail)}
                  className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {t("stageModalTitle")}
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label={t("cancelButton")}
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {detailQuery.isPending && (
          <p role="status" className="py-10 text-center text-sm text-slate-600">
            {t("loadingLabel")}
          </p>
        )}

        {detail && (
          <div className="mt-5 space-y-6">
            <form onSubmit={handleSaveDetails} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  {t("detailLinksHeading")}
                </h3>
                {savedBanner && (
                  <span role="status" className="text-xs font-semibold text-emerald-700">
                    {t("savedFeedback")}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-slate-700">
                <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                  CV: <strong>{detail.cvVariant || "—"}</strong>
                </span>
                <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                  {t("filterFocusLabel")}: <strong>{detail.profileFocus || "—"}</strong>
                </span>
                {detail.salary?.sourceText && (
                  <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                    {detail.salary.sourceText}
                  </span>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="detail-official-url" className="block text-xs font-semibold text-slate-700">
                    {t("fieldOfficialUrl")}
                  </label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      id="detail-official-url"
                      type="url"
                      value={officialUrl}
                      onChange={(e) => setOfficialUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    {detail.officialUrl && (
                      <a
                        href={detail.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("openPosting")}
                        className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:text-sky-700"
                      >
                        <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="detail-company-url" className="block text-xs font-semibold text-slate-700">
                    {t("fieldCompanyUrl")}
                  </label>
                  <input
                    id="detail-company-url"
                    type="url"
                    value={companyUrl}
                    onChange={(e) => setCompanyUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="detail-summary" className="block text-xs font-semibold text-slate-700">
                  {t("fieldCompanySummary")}
                </label>
                <textarea
                  id="detail-summary"
                  rows={2}
                  value={companySummary}
                  onChange={(e) => setCompanySummary(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="detail-notes" className="block text-xs font-semibold text-slate-700">
                  {t("fieldPrivateNotes")}
                </label>
                <textarea
                  id="detail-notes"
                  rows={3}
                  value={privateNotes}
                  onChange={(e) => setPrivateNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="cursor-pointer rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
                >
                  {updateMutation.isPending ? t("savingButton") : t("saveButton")}
                </button>
              </div>
            </form>

            {detail.score && detail.score.total !== null && (
              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  {t("detailScoreHeading")} — {detail.score.total}
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                  {[
                    ["Exp", detail.score.experience],
                    ["Stack", detail.score.stack],
                    ["Seniority", detail.score.seniority],
                    ["Cond.", detail.score.conditions],
                    ["Strategy", detail.score.strategicInterest],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="rounded-lg bg-slate-50 p-2 text-center">
                      <p className="text-slate-600">{label}</p>
                      <p className="font-bold text-slate-900">{val ?? "—"}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {detail.contacts.length > 0 && (
              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  {t("detailContactsHeading")}
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {detail.contacts.map((contact, idx) => (
                    <li key={`${contact.name}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <span className="font-semibold text-slate-900">
                        {contact.name} {contact.role ? `· ${contact.role}` : ""}
                      </span>
                      <span className="text-slate-600">
                        {contact.email ?? contact.channel ?? ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                {t("detailQaHeading")} ({detail.applicationQa.length})
              </h3>
              <ul className="space-y-2">
                {detail.applicationQa.map((qa, idx) => (
                  <li key={`${qa.question}-${idx}`} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">{qa.question}</p>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleCopy(qa.answer, idx)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {copiedIndex === idx ? (
                            <Check aria-hidden="true" className="h-3 w-3 text-emerald-700" />
                          ) : (
                            <Copy aria-hidden="true" className="h-3 w-3" />
                          )}
                          <span>{copiedIndex === idx ? t("copiedAnswer") : t("copyAnswer")}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={t("deleteQaLabel")}
                          onClick={() => handleDeleteQa(idx)}
                          className="cursor-pointer rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-700">{qa.answer}</p>
                    {qa.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {qa.tags.map((tag) => (
                          <span key={tag} className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-900">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              <form onSubmit={handleAddQa} className="space-y-2 border-t border-slate-200 pt-3">
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder={t("fieldInitialQaQuestion")}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                />
                <textarea
                  rows={2}
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder={t("fieldInitialQaAnswer")}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder={t("fieldTags")}
                    className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={updateMutation.isPending || !newQuestion.trim() || !newAnswer.trim()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                  >
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>{t("addQaButton")}</span>
                  </button>
                </div>
              </form>
            </section>

            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                {t("detailTimelineHeading")} ({detail.history.length})
              </h3>
              <ol className="mt-3 space-y-2.5 border-l-2 border-slate-200 pl-4 text-xs">
                {[...detail.history].reverse().map((entry, idx) => (
                  <li key={`${entry.at}-${idx}`}>
                    <p className="font-semibold text-slate-900">
                      {entry.event}{" "}
                      <span className="font-normal text-slate-500">
                        ({entry.fromStage ? `${entry.fromStage} → ` : ""}
                        {entry.toStage})
                      </span>
                    </p>
                    {entry.comment && <p className="mt-0.5 text-slate-700">{entry.comment}</p>}
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {entry.at} {entry.source ? `· ${entry.source}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
