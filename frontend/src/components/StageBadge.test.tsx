import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { StageDefinition } from "../api/schemas";
import { StageBadge } from "./StageBadge";

const ALL_15_STAGES: readonly StageDefinition[] = [
  { code: "saved", group: "pre_apply", labelEn: "Saved", labelEs: "Guardada", icon: "bookmark", color: "slate", order: 0 },
  { code: "preparing", group: "pre_apply", labelEn: "Preparing", labelEs: "Preparando", icon: "file-edit", color: "indigo", order: 1 },
  { code: "applied", group: "waiting", labelEn: "Applied", labelEs: "Aplicada", icon: "send", color: "blue", order: 2 },
  { code: "viewed", group: "waiting", labelEn: "CV Viewed", labelEs: "CV visto / leído", icon: "eye", color: "cyan", order: 3 },
  { code: "ghosted", group: "waiting", labelEn: "No Response (30d+)", labelEs: "Sin respuesta (+30d)", icon: "clock-alert", color: "amber", order: 4 },
  { code: "on_hold", group: "waiting", labelEn: "On Hold", labelEs: "En pausa", icon: "pause-circle", color: "purple", order: 5 },
  { code: "recruiter", group: "active", labelEn: "Recruiter / Screening", labelEs: "Recruiter / Screening", icon: "phone", color: "teal", order: 6 },
  { code: "technical", group: "active", labelEn: "Technical / Challenge", labelEs: "Técnica / Prueba", icon: "code", color: "emerald", order: 7 },
  { code: "architecture", group: "active", labelEn: "Architecture / Manager", labelEs: "Arquitectura / Manager", icon: "layers", color: "green", order: 8 },
  { code: "final", group: "active", labelEn: "Final / Cultural", labelEs: "Final / Cultural", icon: "award", color: "lime", order: 9 },
  { code: "offer", group: "active", labelEn: "Offer Received", labelEs: "Oferta recibida", icon: "sparkles", color: "yellow", order: 10 },
  { code: "accepted", group: "closed", labelEn: "Accepted", labelEs: "Aceptada", icon: "check-circle-2", color: "green", order: 11 },
  { code: "rejected", group: "closed", labelEn: "Rejected", labelEs: "Rechazada", icon: "x-circle", color: "rose", order: 12 },
  { code: "withdrawn", group: "closed", labelEn: "Withdrawn", labelEs: "Retirada por mí", icon: "undo-2", color: "orange", order: 13 },
  { code: "closed", group: "closed", labelEn: "Role Closed", labelEs: "Vacante cerrada", icon: "archive", color: "zinc", order: 14 },
];

describe("StageBadge", () => {
  it("renders decorative icon + localized label for all 15 stages in EN and ES", () => {
    for (const stage of ALL_15_STAGES) {
      const { container, unmount } = render(<StageBadge stage={stage} locale="en" />);
      expect(screen.getByText(stage.labelEn)).toBeInTheDocument();
      const svg = container.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      unmount();

      render(<StageBadge stage={stage} locale="es" />);
      expect(screen.getByText(stage.labelEs)).toBeInTheDocument();
    }
  });
});
