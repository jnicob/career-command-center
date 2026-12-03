# Opportunity Ranking Rubric

## Weighted Formula

Score each dimension from `0` to `100` and compute:

```text
match = experience * 0.35 + stack * 0.25 + seniority * 0.15 + conditions * 0.15 + strategic_interest * 0.10
```

Round to the nearest integer and keep the full dimension breakdown in `score`. Base `experience`, `stack`, and `seniority` strictly on verified claims from the evidence bank. Unconfirmed inferences never add points as evidence, though they may trigger a clarification action.

## Dimensions

| Dimension | Weight | Evaluation Question |
|---|---|---|
| Proven experience | 35% | What share of core responsibilities has direct verified evidence? |
| Tech stack | 25% | Which required technologies are evidenced and at what depth? |
| Seniority & scope | 15% | Do ownership, autonomy, leadership, and decision scope match? |
| Conditions & location | 15% | Does the role satisfy confirmed salary, work mode, language, and legal rules? |
| Strategic interest | 10% | Does it advance target roles, domains, or learning goals? |

Do not default missing posting details to `0`: flag uncertainty explicitly and explain why the score is provisional.

## Classification Thresholds

- `apply_now`: **75–100**, no blocking mandatory gap, and verified availability.
- `investigate`: **50–74**, material uncertainty or potentially bridgeable gap.
- `discard`: **0–49**, blocking mandatory gap, incompatible conditions, or clear red flag.

A failed legal, location, or work-authorization requirement overrides the numeric score. Document any user-approved exception explicitly (for example, applying when a formal degree requirement may be flexible).
