import { X } from "lucide-react";
import { type FormEvent, useState } from "react";

import type { StageTransitionPayload } from "../api/client";
import type { OpportunitySummary, StageCode, StageDefinition } from "../api/schemas";
import { useLocale } from "../i18n/LocaleContext";
import { getLocalIsoDate } from "../utils/date";
import { DialogShell } from "./DialogShell";

const CLOSED_STAGES: ReadonlySet<StageCode> = new Set([
  "rejected",
  "withdrawn",
  "closed",
]);

export interface StageTransitionModalProps {
  readonly opportunity: OpportunitySummary;
  readonly stages: readonly StageDefinition[];
  readonly isPending: boolean;
  readonly errorMessage: string | null;
  readonly onClose: () => void;
  readonly onSubmit: (payload: StageTransitionPayload) => void;
}

export function StageTransitionModal({
  opportunity,
  stages,
  isPending,
  errorMessage,
  onClose,
  onSubmit,
}: StageTransitionModalProps) {
  const { locale, t } = useLocale();
  const [toStage, setToStage] = useState<StageCode>(opportunity.stage);
  const [changedAt, setChangedAt] = useState(() => getLocalIsoDate());
  const [comment, setComment] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [learnings, setLearnings] = useState("");
  const [nextAction, setNextAction] = useState(opportunity.nextAction ?? "");
  const [nextActionDue, setNextActionDue] = useState(opportunity.nextActionDue ?? "");

  const isClosing = CLOSED_STAGES.has(toStage);
  const selectedStageDef = stages.find((s) => s.code === toStage);
  const stageHint = selectedStageDef
    ? locale === "es"
      ? selectedStageDef.descriptionEs
      : selectedStageDef.descriptionEn
    : "";

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
      opportunityId: opportunity.id,
      toStage,
      comment,
      rejectionReason: isClosing ? rejectionReason : undefined,
      learnings: isClosing ? learnings : undefined,
      nextAction,
      nextActionDue: nextActionDue || null,
      updateNextAction: true,
      changedAt: changedAt || null,
    });
  };

  return (
    <DialogShell
      variant="modal"
      labelledBy="stage-modal-title"
      isLocked={isPending}
      maxWidthClass="max-w-lg"
      onClose={onClose}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="stage-modal-title" className="text-base font-bold text-slate-900">
            {t("stageModalTitle")}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {opportunity.company} · {opportunity.role}
          </p>
        </div>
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
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="transition-stage-select"
              className="block text-xs font-semibold text-slate-700"
            >
              {t("stageModalNewStage")}
            </label>
            <select
              id="transition-stage-select"
              aria-describedby={stageHint ? "transition-stage-hint" : undefined}
              value={toStage}
              onChange={(event) => setToStage(event.target.value as StageCode)}
              className="mt-1 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
            >
              {stages.map((stage) => (
                <option key={stage.code} value={stage.code}>
                  {locale === "es" ? stage.labelEs : stage.labelEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="transition-changed-at"
              className="block text-xs font-semibold text-slate-700"
            >
              {t("stageModalChangedAt")}
            </label>
            <input
              id="transition-changed-at"
              type="date"
              aria-describedby="transition-changed-at-hint"
              value={changedAt}
              onChange={(event) => setChangedAt(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
            />
            <p id="transition-changed-at-hint" className="mt-1 text-[11px] text-slate-500">
              {t("stageModalChangedAtHint")}
            </p>
          </div>
        </div>
        {stageHint && (
          <p id="transition-stage-hint" className="-mt-1.5 text-xs text-slate-600">
            {stageHint}
          </p>
        )}

        <div>
          <label
            htmlFor="transition-comment"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("stageModalComment")}
          </label>
          <textarea
            id="transition-comment"
            rows={2}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder={t("stageModalCommentPlaceholder")}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
          />
        </div>

        {isClosing && (
          <div className="grid gap-3 rounded-lg border border-rose-200 bg-rose-50/50 p-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="transition-rejection-reason"
                className="block text-xs font-semibold text-slate-700"
              >
                {t("stageModalRejectionReason")}
              </label>
              <input
                id="transition-rejection-reason"
                type="text"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
            <div>
              <label
                htmlFor="transition-learnings"
                className="block text-xs font-semibold text-slate-700"
              >
                {t("stageModalLearnings")}
              </label>
              <input
                id="transition-learnings"
                type="text"
                value={learnings}
                onChange={(event) => setLearnings(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
              />
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="transition-next-action"
              className="block text-xs font-semibold text-slate-700"
            >
              {t("stageModalNextAction")}
            </label>
            <input
              id="transition-next-action"
              type="text"
              value={nextAction}
              onChange={(event) => setNextAction(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
            />
          </div>
          <div>
            <label
              htmlFor="transition-next-action-due"
              className="block text-xs font-semibold text-slate-700"
            >
              {t("stageModalNextActionDue")}
            </label>
            <input
              id="transition-next-action-due"
              type="date"
              value={nextActionDue}
              onChange={(event) => setNextActionDue(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:border-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700/20"
            />
          </div>
        </div>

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
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            {t("cancelButton")}
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="cursor-pointer rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-1"
          >
            {isPending ? t("savingButton") : t("saveButton")}
          </button>
        </div>
      </form>
    </DialogShell>
  );
}
