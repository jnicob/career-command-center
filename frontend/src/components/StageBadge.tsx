import {
  Archive,
  Award,
  Bookmark,
  CheckCircle2,
  ClockAlert,
  Code,
  Eye,
  FilePenLine,
  Layers,
  type LucideIcon,
  PauseCircle,
  Phone,
  Send,
  Sparkles,
  Undo2,
  XCircle,
} from "lucide-react";

import type { StageColor, StageDefinition, StageIconName } from "../api/schemas";
import type { Locale } from "../i18n/messages";

const STAGE_ICON_MAP: Record<StageIconName, LucideIcon> = {
  bookmark: Bookmark,
  "file-edit": FilePenLine,
  send: Send,
  eye: Eye,
  "clock-alert": ClockAlert,
  "pause-circle": PauseCircle,
  phone: Phone,
  code: Code,
  layers: Layers,
  award: Award,
  sparkles: Sparkles,
  "check-circle-2": CheckCircle2,
  "x-circle": XCircle,
  "undo-2": Undo2,
  archive: Archive,
};

const STAGE_COLOR_CLASSES: Record<StageColor, string> = {
  slate: "border-slate-300 bg-slate-100 text-slate-800",
  indigo: "border-indigo-300 bg-indigo-50 text-indigo-800",
  blue: "border-blue-300 bg-blue-50 text-blue-800",
  cyan: "border-cyan-300 bg-cyan-50 text-cyan-900",
  amber: "border-amber-300 bg-amber-50 text-amber-900",
  purple: "border-purple-300 bg-purple-50 text-purple-800",
  teal: "border-teal-300 bg-teal-50 text-teal-900",
  emerald: "border-emerald-300 bg-emerald-50 text-emerald-900",
  green: "border-green-300 bg-green-50 text-green-900",
  lime: "border-lime-300 bg-lime-50 text-lime-900",
  yellow: "border-yellow-400 bg-yellow-50 text-yellow-900",
  rose: "border-rose-300 bg-rose-50 text-rose-800",
  orange: "border-orange-300 bg-orange-50 text-orange-900",
  zinc: "border-zinc-300 bg-zinc-100 text-zinc-800",
};

export interface StageBadgeProps {
  readonly stage: StageDefinition;
  readonly locale: Locale;
}

export function StageBadge({ stage, locale }: StageBadgeProps) {
  const Icon = STAGE_ICON_MAP[stage.icon];
  const colorClasses = STAGE_COLOR_CLASSES[stage.color];
  const label = locale === "es" ? stage.labelEs : stage.labelEn;

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        colorClasses,
      ].join(" ")}
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
