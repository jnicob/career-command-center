---
name: run-interview-practice
description: Use when running mock interviews, practicing recruiter screening, technical or live-coding challenges, system design, architecture, behavioral STAR stories, leadership rounds, or role-tailored interview prep in English or Spanish
---

# Run Interview & Technical Practice

## Inputs

Identify practice mode, target seniority level, approximate duration, session language (**English or Spanish** — switchable on demand), and (when tailored to an active opportunity) the tracker record (`applications/tracker.yaml`, including `offer_summary`, `application_qa`, and `private_notes`), evidence bank (`master-cv/evidence-bank.yaml`), and past practice notes.

If non-critical settings are omitted, default to **Senior** level and state the assumption explicitly.

## Supported Practice Modes

- **Recruiter / Screening:** pitch, career transitions, compensation/rate framing, English/Spanish fluency, and smart candidate questions.
- **Technical & Live Coding:** language/framework deep dives, debugging, refactoring, API contracts, testing/TDD, and time-boxed coding challenges tailored to the role's stack.
- **Architecture & System Design:** end-to-end API platforms, boundaries, scalability, reliability, security, observability, data modeling, and trade-offs.
- **Domain-Specific Rounds:** specialized tracks aligned with the posting (e.g., AI agents/LLM orchestration, healthcare interoperability HL7/FHIR, frontend architecture, cloud/DevEx).
- **Behavioral & Leadership (STAR):** structured Situation, Task, Action, Result, and reflection grounded strictly in verified experience.
- **Role-Tailored Mock:** derived directly from an active opportunity in `tracker.yaml`.

## Workflow

1. **Configure rubric:** select 3–5 observable competencies, difficulty, and pass criteria using [interview-rubric.md](references/interview-rubric.md).
2. **One question at a time:** ask **exactly one** question (or one coding prompt) and stop to wait for the user's answer.
3. **Probe realistically:** ask targeted follow-ups based on what the user actually answered. Do **not** reveal the solution or give a full debrief while the mock is active.
4. **Adapt difficulty carefully:** calibrate based on technical accuracy and reasoning depth — never mistake verbal fluency (or non-native phrasing) for technical mastery or lack of it.
5. **Debrief on completion (or when requested):** score each competency (`1–5`) with direct evidence from the conversation, separating accuracy, depth, trade-offs, communication, and seniority signals.
6. **Actionable improvement pack:** provide a stronger reference answer (in the session language, plus bilingual key phrases when helpful), concrete study topics, and one targeted follow-up drill.
7. **Persist only with approval:** ask before saving private practice summaries to `interviews/` or updating opportunity notes in `tracker.yaml`.

## Output Shape

- **During active session:** one focused question or realistic follow-up probe only (plus a brief graded hint if the user explicitly asks or gets stuck).
- **At debrief:** competency scorecard, observed strengths, concrete gaps/errors, improved reference answer, study checklist, and next practice drill.

## Hard Boundaries

- **One question rule:** never dump a list of 5 questions during an active mock session.
- **No premature solutions:** never spoil answers mid-interview unless the user stops the mock or requests coaching mode.
- **Evidence integrity:** never invent or assume past candidate experience absent from `evidence-bank.yaml`.
- **Fair evaluation:** never penalize a candidate for reasonable architectural disagreement — evaluate the reasoning and trade-offs.
- **Privacy & confidentiality:** never request confidential employer data or secrets as examples; keep weaknesses and scores strictly in the private data directory.
