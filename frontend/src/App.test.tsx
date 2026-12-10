import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";
import { LocaleProvider } from "./i18n/LocaleContext";

const STAGES_WIRE = {
  stages: [
    { code: "saved", group: "pre_apply", label_en: "Saved", label_es: "Guardada", icon: "bookmark", color: "slate", order: 0 },
    { code: "preparing", group: "pre_apply", label_en: "Preparing", label_es: "Preparando", icon: "file-edit", color: "indigo", order: 1 },
    { code: "applied", group: "waiting", label_en: "Applied", label_es: "Aplicada", icon: "send", color: "blue", order: 2 },
    { code: "viewed", group: "waiting", label_en: "CV Viewed", label_es: "CV visto / leído", icon: "eye", color: "cyan", order: 3 },
    { code: "ghosted", group: "waiting", label_en: "No Response (30d+)", label_es: "Sin respuesta (+30d)", icon: "clock-alert", color: "amber", order: 4 },
    { code: "on_hold", group: "waiting", label_en: "On Hold", label_es: "En pausa", icon: "pause-circle", color: "purple", order: 5 },
    { code: "recruiter", group: "active", label_en: "Recruiter / Screening", label_es: "Recruiter / Screening", icon: "phone", color: "teal", order: 6 },
    { code: "technical", group: "active", label_en: "Technical / Challenge", label_es: "Técnica / Prueba", icon: "code", color: "emerald", order: 7, description_en: "Technical interview or coding challenge.", description_es: "Entrevista técnica o prueba de código." },
    { code: "architecture", group: "active", label_en: "Architecture / Manager", label_es: "Arquitectura / Manager", icon: "layers", color: "green", order: 8 },
    { code: "final", group: "active", label_en: "Final / Cultural", label_es: "Final / Cultural", icon: "award", color: "lime", order: 9 },
    { code: "offer", group: "active", label_en: "Offer Received", label_es: "Oferta recibida", icon: "sparkles", color: "yellow", order: 10 },
    { code: "accepted", group: "closed", label_en: "Accepted", label_es: "Aceptada", icon: "check-circle-2", color: "green", order: 11 },
    { code: "rejected", group: "closed", label_en: "Rejected", label_es: "Rechazada", icon: "x-circle", color: "rose", order: 12 },
    { code: "withdrawn", group: "closed", label_en: "Withdrawn", label_es: "Retirada por mí", icon: "undo-2", color: "orange", order: 13 },
    { code: "closed", group: "closed", label_en: "Role Closed", label_es: "Vacante cerrada", icon: "archive", color: "zinc", order: 14 },
  ],
};

const OPPORTUNITIES_WIRE = {
  items: [
    {
      id: "opp-1",
      dedupe_key: "acme::interoperability",
      company: "Acme Health Tech",
      role: "Senior Healthcare Interoperability Engineer",
      stage: "technical",
      stage_group: "active",
      profile_focus: "healthcare",
      cv_variant: "healthcare",
      location: "Remote (EU)",
      work_mode: "remote",
      employment_type: "permanent",
      language: ["en", "es"],
      salary: { min: 50000, max: 58000, currency: "EUR", period: "year", source_text: "50k-58k EUR" },
      official_url: "https://example.com/jobs/acme",
      company_url: "https://example.com/acme",
      source: "sample",
      applied_at: "2026-12-01",
      last_activity_at: "2026-12-02",
      score: { total: 88, experience: 90, stack: 85, seniority: 90, conditions: 85, strategic_interest: 90, scored_at: "2026-12-01T10:00:00Z" },
      company_summary: "Clinical interoperability platform.",
      next_action: "Prepare technical interview",
      next_action_due: "2026-12-06",
      is_stale: false,
      days_since_activity: 1,
      qa_count: 1,
    },
    {
      id: "opp-2",
      dedupe_key: "nimbus::fullstack",
      company: "Nimbus AI",
      role: "Senior Full-Stack Engineer",
      stage: "applied",
      stage_group: "waiting",
      profile_focus: "ai_platform",
      cv_variant: "fullstack",
      location: "Remote (Spain)",
      work_mode: "remote",
      employment_type: "permanent",
      language: ["en"],
      salary: null,
      official_url: null,
      source_urls: ["https://example.com/jobs/nimbus-source"],
      company_url: null,
      source: "sample",
      applied_at: "2026-10-15",
      last_activity_at: "2026-10-15",
      score: null,
      company_summary: null,
      next_action: null,
      next_action_due: null,
      is_stale: true,
      days_since_activity: 49,
      qa_count: 0,
    },
  ],
  total: 2,
  unfiltered_total: 2,
  limit: 100,
  next_cursor: null,
  group_counts: {
    pre_apply: 0,
    waiting: 1,
    active: 1,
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
    technical: 1,
    architecture: 0,
    final: 0,
    offer: 0,
    accepted: 0,
    rejected: 0,
    withdrawn: 0,
    closed: 0,
  },
  stale_count: 1,
  reminder_count: 1,
  available_focuses: ["ai_platform", "healthcare"],
  available_sources: ["sample"],
};

function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider defaultLocale="en">
        <App />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("Career Command Center tracer slice UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads 15 stages + opportunities and switches immediately from EN to ES", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (url.includes("/api/opportunities")) {
        return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    });

    renderApp();

    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();
    expect(screen.getByText("Nimbus AI")).toBeInTheDocument();
    expect(screen.getAllByText("Technical / Challenge").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/30d\+ stale/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /open job posting: nimbus ai/i }),
    ).toHaveAttribute("href", "https://example.com/jobs/nimbus-source");

    const tableRegion = screen.getByRole("region", { name: /opportunities/i });
    expect(tableRegion).toHaveAttribute("tabindex", "0");

    // Toggle to Spanish in one click
    await user.click(screen.getByRole("button", { name: "ES" }));

    expect(screen.getAllByText("Técnica / Prueba").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Sin respuesta \+30d/i)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /candidaturas/i })).toBeInTheDocument();
  });

  it("shows an accessible error state with retry recovery when API fails", async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (shouldFail) {
        return new Response(
          JSON.stringify({
            error: {
              code: "tracker_not_found",
              message: "Application tracker file was not found.",
              details: [],
            },
          }),
          { status: 503 },
        );
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();

    const alert = await screen.findByRole("alert");
    expect(alert).toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText("Acme Health Tech")).toBeInTheDocument();
    });
  });

  it("shows an explicit empty state when there are zero opportunities", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          items: [],
          total: 0,
          unfiltered_total: 0,
          limit: 100,
          next_cursor: null,
          group_counts: { pre_apply: 0, waiting: 0, active: 0, closed: 0 },
          stage_counts: {
            saved: 0,
            preparing: 0,
            applied: 0,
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
          stale_count: 0,
          reminder_count: 0,
          available_focuses: [],
          available_sources: [],
        }),
        { status: 200 },
      );
    });

    renderApp();

    expect(await screen.findByText(/no opportunities found/i)).toBeInTheDocument();
  });

  it("hides zero-count stages by default, toggles all 15, and filters on stage click", async () => {
    const user = userEvent.setup();
    const requestedUrls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      requestedUrls.push(url);
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (url.includes("stage=technical")) {
        return new Response(
          JSON.stringify({
            ...OPPORTUNITIES_WIRE,
            items: [OPPORTUNITIES_WIRE.items[0]],
            total: 1,
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();

    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();
    // Clear filters button stays mounted in a fixed slot (0 active, disabled) to avoid layout shift
    const clearButton = screen.getByRole("button", { name: /clear filters/i });
    expect(clearButton).toBeDisabled();
    expect(clearButton).toHaveTextContent("0");

    // Stage guide hint lives in a hover/focus tooltip on "Filter by Stage" rather than inline prose
    const stageHeadingTooltip = screen.getByRole("tooltip", {
      name: /click any stage pill to filter immediately/i,
    });
    expect(stageHeadingTooltip).toBeInTheDocument();

    // Zero-count stage "Saved" is hidden by default
    expect(screen.queryByRole("button", { name: /saved/i })).not.toBeInTheDocument();

    // Clicking "Show all 15 stages" reveals zero-count stages
    await user.click(screen.getByRole("button", { name: /show all 15 stages/i }));
    expect(screen.getByRole("button", { name: /saved/i })).toBeInTheDocument();

    // Clicking a populated stage button filters automatically
    await user.click(screen.getByRole("button", { name: /technical \/ challenge/i }));
    await waitFor(() => {
      expect(requestedUrls.some((url) => url.includes("stage=technical"))).toBe(true);
    });
    await waitFor(() => {
      expect(screen.queryByText("Nimbus AI")).not.toBeInTheDocument();
    });
    expect(clearButton).toBeEnabled();
    expect(clearButton).toHaveTextContent("1");
    expect(screen.getByText(/stage: technical \/ challenge/i)).toBeInTheDocument();

    await user.click(clearButton);
    expect(clearButton).toBeDisabled();
    expect(clearButton).toHaveTextContent("0");
  });

  it("sorts by clicking column headers and updates aria-sort + API query params", async () => {
    const user = userEvent.setup();
    const requestedUrls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      requestedUrls.push(url);
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();

    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();

    const companyButton = screen.getByRole("button", { name: /company & role/i });
    await user.click(companyButton);
    await waitFor(() => {
      expect(
        requestedUrls.some((url) => url.includes("sort_by=company&sort_dir=asc")),
      ).toBe(true);
    });
    expect(companyButton.closest("th")).toHaveAttribute("aria-sort", "ascending");

    const scoreButton = screen.getByRole("button", { name: /^score$/i });
    await user.click(scoreButton);
    await waitFor(() => {
      expect(
        requestedUrls.some((url) => url.includes("sort_by=score&sort_dir=desc")),
      ).toBe(true);
    });
    expect(scoreButton.closest("th")).toHaveAttribute("aria-sort", "descending");
  });

  it("opens stage transition modal and sends PATCH /api/opportunities/{id}/stage", async () => {
    const user = userEvent.setup();
    const patchBodies: Record<string, unknown>[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (url.endsWith("/api/reminders")) {
        return new Response(
          JSON.stringify({ items: [], overdue_count: 0, total: 0 }),
          { status: 200 },
        );
      }
      if (url.includes("/stage") && init?.method === "PATCH") {
        patchBodies.push(JSON.parse(String(init.body)) as Record<string, unknown>);
        return new Response(
          JSON.stringify({ ...OPPORTUNITIES_WIRE.items[0], stage: "final" }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();
    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /update stage: acme health tech/i }));
    expect(screen.getByRole("dialog", { name: /update stage/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/target stage/i), "final");
    const changeDateInput = screen.getByLabelText<HTMLInputElement>(/change date/i);
    expect(changeDateInput.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await user.clear(changeDateInput);
    await user.type(changeDateInput, "2026-12-03");
    await user.type(screen.getByLabelText(/comment/i), "Great technical round");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(patchBodies.length).toBe(1);
    });
    expect(patchBodies[0]?.to_stage).toBe("final");
    expect(patchBodies[0]?.comment).toBe("Great technical round");
    expect(patchBodies[0]?.changed_at).toBe("2026-12-03");
  });

  it("opens detail drawer, creates a new opportunity, and searches global Q&A bank", async () => {
    const user = userEvent.setup();
    const postBodies: Record<string, unknown>[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (url.endsWith("/api/reminders")) {
        return new Response(
          JSON.stringify({ items: [], overdue_count: 0, total: 0 }),
          { status: 200 },
        );
      }
      if (url.endsWith("/api/opportunities/opp-1")) {
        return new Response(
          JSON.stringify({
            ...OPPORTUNITIES_WIRE.items[0],
            contacts: [{ name: "Alex", role: "Recruiter", email: "a@example.com", channel: "email" }],
            application_qa: [
              { question: "Target salary?", answer: "55k EUR", tags: ["salary"], asked_at: "2026-12-01" },
            ],
            history: [
              { at: "2026-12-01T09:00:00Z", from_stage: null, to_stage: "technical", event: "Applied", comment: null, source: "sample" },
            ],
            rejection_reason: null,
            learnings: null,
            private_notes: "Review FHIR",
          }),
          { status: 200 },
        );
      }
      if (url.endsWith("/api/opportunities") && init?.method === "POST") {
        postBodies.push(JSON.parse(String(init.body)) as Record<string, unknown>);
        return new Response(
          JSON.stringify({
            ...OPPORTUNITIES_WIRE.items[0],
            id: "opp-new",
            company: "Solaris Tech",
            role: "Staff Engineer",
            contacts: [],
            application_qa: [],
            history: [],
            rejection_reason: null,
            learnings: null,
            private_notes: null,
          }),
          { status: 201 },
        );
      }
      if (url.includes("/api/qa")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                opportunity_id: "opp-1",
                company: "Acme Health Tech",
                role: "Senior Engineer",
                stage: "technical",
                question: "Target salary?",
                answer: "55k EUR",
                tags: ["salary"],
                asked_at: "2026-12-01",
              },
            ],
            total: 1,
            available_tags: ["salary"],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();
    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();

    // Open detail drawer by clicking company button
    await user.click(screen.getByRole("button", { name: "Acme Health Tech" }));
    expect(await screen.findByText("Target salary?")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    // Open Quick Entry modal and create an opportunity
    await user.click(screen.getByRole("button", { name: /new opportunity/i }));
    await user.type(screen.getByLabelText(/company \*/i), "Solaris Tech");
    await user.type(screen.getByLabelText(/role \*/i), "Staff Engineer");
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    await waitFor(() => {
      expect(postBodies.length).toBe(1);
    });
    expect(postBodies[0]?.company).toBe("Solaris Tech");

    // Switch to Q&A Bank tab
    await user.click(screen.getByRole("button", { name: /q&a bank/i }));
    expect(await screen.findByText("Searchable Application Q&A Bank")).toBeInTheDocument();
    expect(await screen.findByText("55k EUR")).toBeInTheDocument();
  });

  it("opens Interview Prep hub from active row with drills, STAR stories, and playbooks", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (url.endsWith("/api/reminders")) {
        return new Response(
          JSON.stringify({ items: [], overdue_count: 0, total: 0 }),
          { status: 200 },
        );
      }
      if (url.includes("/api/evidence")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "claim-1",
                claim: "Built OpenAPI FHIR gateway",
                result: "Cut onboarding time by 40%",
                technologies: ["FastAPI", "FHIR"],
                classification: "architecture",
                experience_id: "exp-1",
                notes: "Focus on observability",
              },
            ],
            total: 1,
            available_technologies: ["FastAPI", "FHIR"],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();
    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();

    // Active-stage row exposes direct Practice button
    await user.click(screen.getByRole("button", { name: /practice/i }));
    expect(await screen.findByText("Interview & Technical Practice Hub")).toBeInTheDocument();
    expect(await screen.findByText(/Built OpenAPI FHIR gateway/i)).toBeInTheDocument();

    // Switch playbook tab to Architecture / System Design
    await user.click(screen.getByRole("tab", { name: /architecture \/ system design/i }));
    expect(screen.getByText(/functional \+ non-functional requirements/i)).toBeInTheDocument();
  });

  it("handles stacked Escape, preserves notes draft on atomic Q&A add, blocks unsafe drawer URLs, and shows stage hints", async () => {
    const user = userEvent.setup();
    const qaPostUrls: string[] = [];

    const detailPayload = {
      ...OPPORTUNITIES_WIRE.items[0],
      official_url: "javascript:alert(1)",
      contacts: [],
      application_qa: [],
      history: [],
      rejection_reason: null,
      learnings: null,
      private_notes: "Initial note",
    };

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (url.endsWith("/api/reminders")) {
        return new Response(
          JSON.stringify({ items: [], overdue_count: 0, total: 0 }),
          { status: 200 },
        );
      }
      if (url.endsWith("/api/opportunities/opp-1/qa") && init?.method === "POST") {
        qaPostUrls.push(url);
        return new Response(
          JSON.stringify({
            ...detailPayload,
            application_qa: [
              { question: "Notice?", answer: "2 weeks", tags: ["availability"], asked_at: "2026-12-04" },
            ],
          }),
          { status: 201 },
        );
      }
      if (url.endsWith("/api/opportunities/opp-1")) {
        return new Response(JSON.stringify(detailPayload), { status: 200 });
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();
    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();

    // Expand Stage Guide to see contextual stage hint
    await user.click(screen.getByRole("button", { name: /stage guide/i }));
    expect(screen.getByText("Technical interview or coding challenge.")).toBeInTheDocument();

    // Open detail drawer; unsafe javascript: URL must NOT render an anchor link inside drawer
    await user.click(screen.getByRole("button", { name: "Acme Health Tech" }));
    const drawer = await screen.findByRole("dialog", { name: "Acme Health Tech" });
    expect(drawer).toBeInTheDocument();
    expect(within(drawer).queryByRole("link", { name: /open job posting/i })).not.toBeInTheDocument();

    // Edit notes draft, then add a Q&A atomically -> unsaved notes draft must survive!
    const notesInput = within(drawer).getByLabelText(/private notes/i);
    await user.clear(notesInput);
    await user.type(notesInput, "Unsaved draft note");

    await user.type(within(drawer).getByLabelText(/initial screening question/i), "Notice?");
    await user.type(within(drawer).getByLabelText(/^answer$/i), "2 weeks");
    await user.click(within(drawer).getByRole("button", { name: /add q&a/i }));

    await waitFor(() => {
      expect(qaPostUrls.length).toBe(1);
    });
    expect(within(drawer).getByLabelText(/private notes/i)).toHaveValue("Unsaved draft note");

    // Open Stage modal from inside Drawer -> Escape closes ONLY Stage modal, leaving Drawer open!
    await user.click(within(drawer).getByRole("button", { name: /^update stage$/i }));
    const stageModal = screen.getByRole("dialog", { name: /update stage/i });
    expect(stageModal).toBeInTheDocument();
    expect(within(stageModal).getByText("Technical interview or coding challenge.")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: /update stage/i })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Acme Health Tech" })).toBeInTheDocument();
  });

  it("loads Insights & AI tab lazily with priorities, conversion stats, and assistant prompts", async () => {
    const user = userEvent.setup();
    const fetchedUrls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      fetchedUrls.push(url);
      if (url.endsWith("/api/stages")) {
        return new Response(JSON.stringify(STAGES_WIRE), { status: 200 });
      }
      if (url.endsWith("/api/reminders")) {
        return new Response(
          JSON.stringify({ items: [], overdue_count: 0, total: 0 }),
          { status: 200 },
        );
      }
      if (url.endsWith("/api/insights")) {
        return new Response(
          JSON.stringify({
            follow_up_priorities: [
              {
                opportunity_id: "opp-1",
                company: "Acme Health Tech",
                role: "Senior Engineer",
                stage: "technical",
                reason_code: "overdue_reminder",
                days_since_activity: 6,
                next_action: "Follow up on technical round",
                next_action_due: "2026-12-01",
              },
            ],
            rejection_patterns: [{ reason: "Budget freeze", count: 2 }],
            recent_learnings: [],
            focus_breakdown: [
              {
                focus: "healthcare",
                total: 4,
                active: 1,
                interviews_reached: 2,
                closed: 1,
                response_rate_pct: 50,
              },
            ],
            cv_variant_breakdown: [
              { cv_variant: "healthcare", total: 4, interviews_reached: 2, response_rate_pct: 50 },
            ],
            data_gaps: {
              missing_url_active_or_saved: 1,
              missing_url_ids: ["opp-1"],
              active_missing_next_action: 0,
              total_qa_entries: 4,
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(OPPORTUNITIES_WIRE), { status: 200 });
    });

    renderApp();
    expect(await screen.findByText("Acme Health Tech")).toBeInTheDocument();
    expect(fetchedUrls.some((u) => u.endsWith("/api/insights"))).toBe(false);

    await user.click(screen.getByRole("button", { name: /insights & ai/i }));
    expect(await screen.findByText("Pipeline Insights & AI Assistant Sync")).toBeInTheDocument();
    expect(await screen.findByText("Budget freeze")).toBeInTheDocument();
    expect(screen.getByText(/sync job emails/i)).toBeInTheDocument();
    expect(screen.getByText(/discover job leads from email alerts/i)).toBeInTheDocument();

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    // Customize lookback window & toggle a portal chip, then copy discovery prompt
    await user.selectOptions(screen.getByLabelText(/email lookback window/i), "14");
    await user.click(screen.getByRole("button", { name: "Computrabajo" })); // toggle off
    await user.click(screen.getByRole("button", { name: "Computrabajo" })); // toggle back on
    await user.click(screen.getByRole("button", { name: /copy discovery prompt/i }));

    expect(writeText).toHaveBeenCalledTimes(1);
    const copiedPrompt = String(writeText.mock.calls[0]?.[0] ?? "");
    expect(copiedPrompt).toContain("14");
    expect(copiedPrompt).toContain("LinkedIn");
    expect(copiedPrompt).toContain("InfoJobs");
    expect(copiedPrompt).toContain("Computrabajo");
    expect(copiedPrompt).toContain("career-assistant-sync");

    // Combine lookback window with independent "Unread emails only" checkbox and copy again
    await user.click(screen.getByRole("checkbox", { name: /unread emails only/i }));
    await user.click(screen.getByRole("button", { name: /copy discovery prompt/i }));
    expect(writeText).toHaveBeenCalledTimes(2);
    const unreadPrompt = String(writeText.mock.calls[1]?.[0] ?? "");
    expect(unreadPrompt).toContain("14");
    expect(unreadPrompt).toContain("is:unread");
  });
});
