# Tendency Proof

**VALORANT scouting where every tendency carries its evidence.**

Built for Cloud9 x JetBrains Sky's The Limit 2026, Category 1 (VAL/GC):
VALORANT Tactical Scouting, Utility Placement & Operator Profiler.

Coaches do not need another heatmap. They need to know whether a pattern is
real: how many rounds support it, how concentrated it is, how confident they
should be, and what to do about it. Tendency Proof answers with evidence
cards, not vibes.

## What it does

- **Utility placement heatmaps** — where each agent's ability is actually
  cast, by team, map, and side, using precise cast positions from the GRID
  ability supplement.
- **Operator profiler** — who holds the Operator, in what share of rounds,
  where they set up at round start, and when their Operator kills land
  (first 20s / 20–40s / 40–70s / later).
- **Evidence on every claim** — rounds observed, rounds with the tendency,
  percentage, hottest-zone concentration, and a High/Medium/Low/Very-low
  confidence label. Weak samples are labelled weak.
- **Predictability score (0–100)** — concentration weighted by evidence
  strength: how readable a tendency is to an opponent.
- **Anti-strat guidance** — concrete counter suggestions scaled to the
  score, including an explicit "do not over-commit" when evidence is thin.
- **Most readable tendencies** — per-team ranking for self-scouting: what
  Cloud9 (or any team) should fix before opponents exploit it.

## Data

Official GRID starter dataset for this hackathon (857 VALORANT series,
2025–2026 seasons). The pipeline streams every series feed plus the ability
spatial supplement and emits **aggregates only** (`public/aggregates.json`:
counts per 20×20 map grid cell). Raw GRID data is licensed for the
hackathon and is never committed to this repository; aggregate results are
what ships.

Rebuild aggregates from a local clone of the starter repo:

```bash
STL_DATA_DIR=/path/to/stl-hackathon-2026-grid-starter npm run build:data
```

## Run

```bash
npm start          # http://localhost:4173
npm test           # insight-engine unit tests
```

Zero dependencies. Node 24+ (built-in zstd for the pipeline).

## JetBrains tooling

Built with **Junie CLI** (JetBrains AI coding agent) alongside the team's
agent workflow; see `AI_SHOWCASE.md` and `.junie/` guidelines. Trial
All Products Pack codes from hackathon registration are used for IDE work.

## Methodology

1. Stream each GRID series feed; track map bounds, team sides, agent
   assignments, and round boundaries (freezetime end = round start).
2. Join ability casts to the spatial supplement by `grid_event_id` for
   precise cast position (quality `ok` only; otherwise GRID position).
3. Bucket cast and Operator-setup positions into a 20×20 grid per map.
4. Denominators are real rounds observed per team/map/side, so every
   percentage has an honest base.
5. Confidence and predictability are deterministic functions of sample
   size and concentration — no model, no invented numbers.

## Limitations

- Cast position is where utility is thrown from, not where it lands; GRID
  does not provide landing locations.
- Operator setups are sampled at round start; mid-round repositioning is
  captured only through kill timing.
- Teams/maps with few rounds are shown with low confidence rather than
  hidden, so coaches see exactly what is not yet proven.
