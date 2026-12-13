# AI-Powered Workflow Story — Tendency Proof

## JetBrains tools in this project

- **Junie CLI 26.9.7** installed and authenticated with a JetBrains account
  created for this hackathon (spotless_soul). Project guidelines for Junie
  are committed in `.junie/guidelines.md`: zero-dependency Node ESM, never
  commit raw GRID data, every claim carries sample size and confidence,
  run tests after touching the insight engine.
- Junie sessions are run from the developer laptop (the agent sandbox
  network could not reach the Junie backend; authentication itself
  succeeded). Session tasks: code review of `lib/insights.mjs` and test
  suggestions for `predictability()`.
- Hackathon All Products Pack / AI Ultimate trial codes were requested at
  registration for IDE work.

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

- Insight engine: 6/6 unit tests (`npm test`).
- Pipeline: 857 series streamed, 1,408,808 ability casts aggregated.
- Demo QA: production homepage renders heatmap + evidence cards from the
  shipped aggregates.
