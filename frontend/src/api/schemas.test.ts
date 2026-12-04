import { describe, expect, it } from "vitest";

import {
  ApiValidationError,
  parseOpportunityListResponse,
  parseStageCatalogResponse,
} from "./schemas";

describe("API boundary Zod schemas", () => {
  it("parses and transforms snake_case stage catalog payload into camelCase", () => {
    const parsed = parseStageCatalogResponse({
      stages: [
        {
          code: "technical",
          group: "active",
          label_en: "Technical / Challenge",
          label_es: "Técnica / Prueba",
          icon: "code",
          color: "emerald",
          order: 7,
          description_en: "Technical round",
          description_es: "Ronda técnica",
        },
      ],
    });

    expect(parsed.stages).toEqual([
      {
        code: "technical",
        group: "active",
        labelEn: "Technical / Challenge",
        labelEs: "Técnica / Prueba",
        icon: "code",
        color: "emerald",
        order: 7,
        descriptionEn: "Technical round",
        descriptionEs: "Ronda técnica",
      },
    ]);
  });

  it("throws ApiValidationError when stage code is unknown", () => {
    expect(() =>
      parseStageCatalogResponse({
        stages: [
          {
            code: "unknown_stage",
            group: "active",
            label_en: "Oops",
            label_es: "Ups",
            icon: "code",
            color: "emerald",
            order: 0,
          },
        ],
      }),
    ).toThrow(ApiValidationError);
  });

  it("parses opportunity list with nullable fields and stale metadata", () => {
    const parsed = parseOpportunityListResponse({
      items: [
        {
          id: "2026-12-01-acme",
          dedupe_key: "acme::eng",
          company: "Acme Corp",
          role: "Senior Engineer",
          stage: "applied",
          stage_group: "waiting",
          profile_focus: "fullstack",
          cv_variant: "fullstack",
          location: "Remote",
          work_mode: "remote",
          employment_type: "permanent",
          language: ["en", "es"],
          salary: null,
          official_url: "https://example.com/job",
          company_url: null,
          source: "sample",
          applied_at: null,
          last_activity_at: "2026-10-01",
          score: null,
          company_summary: null,
          next_action: null,
          next_action_due: null,
          is_stale: true,
          days_since_activity: 63,
          qa_count: 0,
        },
      ],
      total: 1,
      unfiltered_total: 1,
      limit: 100,
      next_cursor: null,
      group_counts: {
        pre_apply: 0,
        waiting: 1,
        active: 0,
        closed: 0,
      },
      stage_counts: {
        saved: 0,
        preparing: 0,
        applied: 1,
        viewed: 0,
        ghosted: 0,
        on_hold: 0,
        recruiter: 0,
        technical: 0,
        architecture: 0,
        final: 0,
        offer: 0,
        accepted: 0,
        rejected: 0,
        withdrawn: 0,
        closed: 0,
      },
      stale_count: 1,
      reminder_count: 0,
      available_focuses: ["fullstack"],
      available_sources: ["sample"],
    });

    expect(parsed.total).toBe(1);
    expect(parsed.staleCount).toBe(1);
    expect(parsed.groupCounts.waiting).toBe(1);
    expect(parsed.items[0]?.appliedAt).toBeNull();
    expect(parsed.items[0]?.isStale).toBe(true);
    expect(parsed.items[0]?.daysSinceActivity).toBe(63);
  });

  it("rejects malformed opportunity list payloads", () => {
    expect(() => parseOpportunityListResponse({ items: "not-an-array" })).toThrow(
      ApiValidationError,
    );
  });
});
