---
name: tailor-application
description: Use when tailoring a CV, headline, summary, experience bullets, skills, cover letter, screening-question answers, recruiter outreach, or post-interview follow-up message to a specific job posting
---

# Tailor an Application

## Inputs

Read the target posting or description, master CV (`master-cv/`), fixed CV variants (`cv-variants/`, if present), evidence bank (`master-cv/evidence-bank.yaml`), preferences, and existing application Q&A entries (`application_qa` in `applications/tracker.yaml`).

If a URL is provided and browsing is available, verify the live posting during the session; otherwise state explicitly that work is based on an unverified copy.

## Workflow

1. **Deconstruct the posting:** separate mandatory requirements, nice-to-haves, core responsibilities, and cultural signals. Do not treat marketing copy as a hard requirement.
2. **Build the requirements matrix:** `requirement | type | evidence | classification | gap | usage`.
3. **Select evidenced claims and CV variant:** prefer an existing role-focused CV variant when it already fits cleanly; tailor headline, summary, experience bullets, and skills only where it adds real signal while preserving exact dates, companies, titles, and verified metrics. Keep unconfirmed inferences and gaps visible.
4. **Draft application materials:** produce concise ATS- and human-friendly CV updates, cover letter/outreach message, and answers to any extra screening form questions using [application-templates.md](references/application-templates.md). Reuse matching answers from `application_qa` where relevant.
5. **Follow-up mode:** rely strictly on confirmed facts from prior calls/emails; never attribute interest, timelines, or commitments to the other party. When requesting rejection feedback, prefer brief closed-option questions to reduce friction.
6. **Review gate:** present the draft, claims used, uncovered requirements, and any new `application_qa` entries to save. Require explicit approval before finalizing, sending, or updating files.

## Output Shape

Deliver:
1. Requirements matrix.
2. Recommended CV variant (and language: EN / ES) or tailored content blocks.
3. Cover letter, follow-up message, or screening Q&A drafts marked `DRAFT — DO NOT SEND`.
4. Explicit list of verified claims used vs. uncovered requirements/gaps.
5. Proposed `application_qa` entries to persist in `tracker.yaml`.

## Hard Boundaries

- **Zero fabrication:** never invent experience, metrics, technologies, certifications, or outcomes.
- **Never hide mandatory gaps:** surface unmet requirements transparently so the candidate decides how to address them.
- **Contact-details check:** verify that private application PDFs include approved contact details (email/phone) while public portfolio CVs keep private contact fields excluded.
- **No keyword stuffing:** optimize for natural readability alongside ATS clarity.
- **No silent mutations:** never overwrite the master CV, persist tracker edits, or send emails/messages without explicit user approval.
