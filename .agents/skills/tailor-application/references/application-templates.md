# Application Templates & Pre-Send Checks

## Requirements Matrix

| Requirement | Type | Claim / Evidence | Classification | Gap | Proposed Usage |
|---|---|---|---|---|---|
| `${REQUIREMENT}` | mandatory / nice-to-have | `${CLAIM_ID}` | evidenced / unconfirmed_inference / real_gap | `${GAP}` | CV / cover letter / Q&A / omit |

## Tailored CV Structure

1. **Header:** name and approved contact details (include email/phone for direct applications; omit private fields on public portfolio builds).
2. **Headline:** aligned with the target role without inflating actual past titles.
3. **Summary (3–5 lines):** two or three concrete, evidenced strengths relevant to the posting.
4. **Experience (reverse chronological):** contribution + outcome bullets grounded in real evidence. Never force a metric where none is verified.
5. **Skills & supporting sections:** relevant, evidenced technologies; include projects or education where they reinforce fit.

## Cover Letter / Outreach / Follow-Up Message

1. Specific, verifiable reason for interest in the company or role.
2. Two concrete links between core requirements and verified evidence.
3. Brief, matter-of-fact framing of any material gap (if helpful), without vague apologies.
4. Clear, low-friction close that assumes no commitment, timeline, or decision.

## Screening Q&A Entry (`application_qa`)

Store reusable answers with concise tags so they can be searched before future applications or calls:

```yaml
- question: "What is your target gross annual salary?"
  answer: "..."
  tags: ["salary", "compensation"]
  asked_at: "YYYY-MM-DD"
```

## Pre-Send Checklist

- Cross-check every claim against `evidence-bank.yaml`.
- Verify names, dates, titles, companies, URLs, and metrics.
- Confirm PDF attachments contain contact details (and match the posting's language, or attach EN + ES when appropriate).
- Keep the draft labeled `DRAFT — DO NOT SEND` until explicit user approval.
