# AI-Powered Workflow Story — Tendency Proof

## JetBrains tools in this project

- **Junie CLI 26.12.1 (4289.5)** installed on the developer laptop via the
  official JetBrains installer and authenticated with the JetBrains account
  created for this hackathon (spotless_soul), using the hackathon All
  Products Pack / AI Ultimate licenses (redeemed 2026-12-15, valid to
  2027-02-14). Project guidelines for Junie are committed in
  `.junie/guidelines.md`: zero-dependency Node ESM, never commit raw GRID
  data, every claim carries sample size and confidence, run tests after
  touching the insight engine.
- Real Junie session run 2026-12-15 on the developer laptop (the agent
  sandbox network could not reach the Junie backend; authentication itself
  succeeded there). Two tasks, no files modified by Junie:
  1. Code review of `lib/insights.mjs` + `test/insights.test.mjs` — five
     findings (weak samples can trigger strong advice; spatial confidence
     uses the wrong sample; missing positions look like no pattern;
     kill-timing claims omit their sample size; missing denominators
     produce invalid fractions). Verified against the code, then fixed:
     advice is gated on evidence strength, predictability is capped for
     weak samples, spatial/timing claims carry their own sample and
     confidence, missing positions read as unknown, and missing
     denominators render as unavailable — each with a regression test.
  2. Suggested unit test for `predictability()` (concentration sensitivity
     at fixed sample) — verified (100 vs 50) and added to
     `test/insights.test.mjs`.

## How AI was used, honestly

The build was agent-assisted end to end: data pipeline design, insight
engine, UI, tests, and this write-up were produced with an AI coding agent
working under strict evidence rules set by the developer — no fabricated
numbers, weak samples labelled weak, aggregates only from the licensed
GRID dataset, and every tendency in the product carries its sample size.

The same rule shaped the product itself: Tendency Proof exists because
scouting claims without evidence are guesses. The workflow and the tool
enforce the same standard.

## Verification

- Insight engine: 12/12 unit tests (`npm test`), including the
  Junie-suggested concentration test and five regression tests for the
  Junie review findings, added 2026-12-15.
- Pipeline: 857 series streamed, 1,408,808 ability casts aggregated.
- Demo QA: production homepage renders heatmap + evidence cards from the
  shipped aggregates.
