import { useQuery } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Plus, Trash2, X } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import { opportunityDetailQueryOptions } from "../api/queries";
import type {
  OpportunitySummary,
  StageCode,
  StageDefinition,
} from "../api/schemas";
import {
  useAddOpportunityQAMutation,
  useDeleteOpportunityQAMutation,
  useUpdateOpportunityMutation,
} from "../hooks/useOpportunityMutations";
import { useLocale } from "../i18n/LocaleContext";
import { getLocalIsoDate } from "../utils/date";
import { isSafeHttpUrl } from "../utils/url";
import { DialogShell } from "./DialogShell";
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
  const detailQuery = useQuery(opportunityDetailQueryOptions(opportunityId));
  const detail = detailQuery.data;

  const [officialUrl, setOfficialUrl] = useState("");
  const [companyUrl, setCompanyUrl] = useState("");
  const [companySummary, setCompanySummary] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [isDetailsDirty, setIsDetailsDirty] = useState(false);

  const [newQuestion, setNewQuestion] = useState("");
  const [newAnswer, setNewAnswer] = useState("");
  const [newTags, setNewTags] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  // Reset dirty flag whenever we switch to a different opportunity
  useEffect(() => {
    setIsDetailsDirty(false);
  }, [opportunityId]);

  // Only hydrate draft fields from server when user has no unsaved edits
  useEffect(() => {
    if (detail && !isDetailsDirty) {
      setOfficialUrl(detail.officialUrl ?? "");
      setCompanyUrl(detail.companyUrl ?? "");
      setCompanySummary(detail.companySummary ?? "");
      setPrivateNotes(detail.privateNotes ?? "");
    }
  }, [detail, isDetailsDirty]);

  const updateMutation = useUpdateOpportunityMutation((updated) => {
    setOfficialUrl(updated.officialUrl ?? "");
    setCompanyUrl(updated.companyUrl ?? "");
    setCompanySummary(updated.companySummary ?? "");
    setPrivateNotes(updated.privateNotes ?? "");
    setIsDetailsDirty(false);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2000);
  });

  const addQaMutation = useAddOpportunityQAMutation(() => {
    setNewQuestion("");
    setNewAnswer("");
    setNewTags("");
  });

  const deleteQaMutation = useDeleteOpportunityQAMutation();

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
    addQaMutation.mutate({
      opportunityId,
      question: newQuestion.trim(),
      answer: newAnswer.trim(),
      tags: newTags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      askedAt: getLocalIsoDate(),
    });
  };

  const handleDeleteQa = (index: number) => {
    deleteQaMutation.mutate({ opportunityId, qaIndex: index });
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      // Ignore clipboard permission denials in restricted environments.
    }
  };

  const stageDef = detail ? stageByCode.get(detail.stage) : undefined;
  const safeOfficialUrl = detail && isSafeHttpUrl(detail.officialUrl) ? detail.officialUrl : null;

  return (
    <DialogShell
      variant="drawer"
      labelledBy="detail-drawer-title"
      maxWidthClass="max-w-2xl"
      onClose={onClose}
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
                className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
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
          className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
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
              <span className="rounded border border-slate-200 bg-white px-2 py-0.5">
                CV: <strong>{detail.cvVariant || "—"}</strong>
              </span>
              <span className="rounded border border-slate-200 bg-white px-2 py-0.5">
                {t("filterFocusLabel")}: <strong>{detail.profileFocus || "—"}</strong>
              </span>
              {detail.salary?.sourceText && (
                <span className="rounded border border-slate-200 bg-white px-2 py-0.5">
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
                    aria-describedby="detail-url-hint"
                    value={officialUrl}
                    onChange={(e) => {
                      setOfficialUrl(e.target.value);
                      setIsDetailsDirty(true);
                    }}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  {safeOfficialUrl && (
                    <a
                      href={safeOfficialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("openPosting")}
                      className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:text-sky-700"
                    >
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <p id="detail-url-hint" className="mt-0.5 text-[11px] text-slate-500">
                  {t("hintUrlProtocol")}
                </p>
              </div>

              <div>
                <label htmlFor="detail-company-url" className="block text-xs font-semibold text-slate-700">
                  {t("fieldCompanyUrl")}
                </label>
                <input
                  id="detail-company-url"
                  type="url"
                  value={companyUrl}
                  onChange={(e) => {
                    setCompanyUrl(e.target.value);
                    setIsDetailsDirty(true);
                  }}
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
                onChange={(e) => {
                  setCompanySummary(e.target.value);
                  setIsDetailsDirty(true);
                }}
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
                onChange={(e) => {
                  setPrivateNotes(e.target.value);
                  setIsDetailsDirty(true);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>

            {updateMutation.error && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {updateMutation.error.message}
              </p>
            )}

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
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                {t("detailQaHeading")} ({detail.applicationQa.length})
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-600">{t("hintQaReuse")}</p>
            </div>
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
                        disabled={deleteQaMutation.isPending}
                        onClick={() => handleDeleteQa(idx)}
                        className="cursor-pointer rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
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
                aria-label={t("fieldInitialQaQuestion")}
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder={t("fieldInitialQaQuestion")}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
              <textarea
                rows={2}
                aria-label={t("fieldInitialQaAnswer")}
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                placeholder={t("fieldInitialQaAnswer")}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label={t("fieldTags")}
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder={t("fieldTags")}
                  className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  disabled={addQaMutation.isPending || !newQuestion.trim() || !newAnswer.trim()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{t("addQaButton")}</span>
                </button>
              </div>
              {addQaMutation.error && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {addQaMutation.error.message}
                </p>
              )}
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
    </DialogShell>
  );
}
