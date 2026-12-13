# Tendency Proof — Junie guidelines

- Zero-dependency Node 24 ESM. No build step.
- Never commit GRID raw data (*.zst, *.jsonl, meta extracts). Aggregates only.
- Every user-facing claim must carry sample size + confidence. Weak samples stay labelled weak.
- Run `npm test` after touching lib/insights.mjs; keep public/insights.mjs in sync.
