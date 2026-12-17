// Pure insight engine: turns aggregate counts into evidence-backed tendency
// cards. Every claim carries sample size and a confidence label; weak
// samples are labelled weak instead of being dressed up as facts.
//
// Evidence rules hardened after a Junie CLI code review on 2026-12-15:
// advice is gated on evidence strength, spatial confidence is weighted by
// the observations supporting it, missing evidence is distinguished from a
// dispersed pattern, kill-timing claims carry their own sample size, and a
// missing denominator renders as unavailable instead of an invalid fraction.

export function confidence(rounds) {
  if (rounds >= 60) return 'High';
  if (rounds >= 30) return 'Medium';
  if (rounds >= 12) return 'Low';
  return 'Very low';
}

// Share of casts concentrated in the single hottest cell, 0..1.
export function concentration(cells, casts) {
  if (!casts) return 0;
  return Math.max(0, ...Object.values(cells)) / casts;
}

// Predictability score 0..100: how readable a tendency is to an opponent.
// Combines concentration with evidence strength (rounds observed). Weak
// evidence caps the score: under 12 rounds it cannot exceed 24, so a tiny
// sample can never read as a strong pattern.
export function predictability(cells, casts, rounds) {
  const conc = concentration(cells, casts);
  const evidence = Math.min(1, rounds / 60);
  const score = Math.round(100 * conc * (0.4 + 0.6 * evidence));
  if (rounds < 12) return Math.min(score, 24);
  if (rounds < 30) return Math.min(score, 44);
  return score;
}

export function topCells(cells, n = 3) {
  return Object.entries(cells)
    .map(([cell, count]) => ({ cell: Number(cell), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

// "n/d (pct%)" when the denominator is known; an honest "n rounds
// (denominator unavailable)" when it is not, never an invalid n/0 fraction.
// Buy-phase casts (e.g. Astra stars placed before freezetime ends) can be
// recorded in rounds outside the freezetime denominator, so n can exceed d:
// render that honestly instead of an impossible percentage above 100.
function fraction(numerator, denominator, unit) {
  if (!denominator) return `${numerator} ${unit} (denominator unavailable)`;
  if (numerator > denominator)
    return `${numerator} recorded ${unit} (denominator: ${denominator} ${unit} observed; buy-phase casts can fall outside it)`;
  return `${numerator}/${denominator} ${unit} (${Math.round(100 * numerator / denominator)}%)`;
}

// Display names: GRID ids are lowercase slugs ("viper", "toxic-screen").
const pretty = (slug) => String(slug).split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

export function abilityInsight(row, denominatorRounds) {
  const rounds = denominatorRounds ?? 0;
  const conc = concentration(row.cells, row.casts);
  // Spatial claims rest on the casts themselves, not on team rounds:
  // eight casts in one cell is weak spatial evidence even over 60 rounds.
  const spatialConfidence = confidence(row.casts);
  return {
    ...row,
    denominatorRounds: rounds,
    pctRounds: rounds ? Math.min(100, Math.round(100 * row.roundsWithCast / rounds)) : null,
    concentration: conc,
    confidence: confidence(rounds),
    spatialConfidence,
    spatialSample: row.casts,
    predictability: predictability(row.cells, row.casts, Math.min(rounds, row.casts)),
    headline: `${row.team} ${pretty(row.agent)} casts ${pretty(row.ability)} on ${pretty(row.map)} (${row.side}) in ${fraction(row.roundsWithCast, rounds, 'rounds')}; hottest zone holds ${Math.round(conc * 100)}% of ${row.casts} casts (spatial sample: ${row.casts} casts, ${spatialConfidence} confidence).`,
  };
}

export function operatorInsight(row, denominatorRounds) {
  const rounds = denominatorRounds ?? 0;
  const positions = Object.values(row.cells).reduce((a, b) => a + b, 0);
  const totalTiming = row.timing.reduce((a, b) => a + b, 0);
  const early = totalTiming ? Math.round(100 * (row.timing[0] + row.timing[1]) / totalTiming) : null;
  const spatialConfidence = confidence(positions);
  const timingConfidence = confidence(totalTiming);
  return {
    ...row,
    denominatorRounds: rounds,
    pctRoundsWithOperator: rounds ? Math.min(100, Math.round(100 * row.roundsWithOperator / rounds)) : null,
    earlyKillPct: early,
    timingSample: totalTiming,
    timingConfidence,
    confidence: confidence(rounds),
    spatialConfidence,
    spatialSample: positions,
    // No recorded positions means the spatial pattern is unknown, not
    // dispersed: predictability stays null instead of a misleading zero.
    predictability: positions ? predictability(row.cells, positions, Math.min(rounds, positions)) : null,
    headline: `${row.player} (${row.team}, ${pretty(row.agent)}) holds an Operator in ${fraction(row.roundsWithOperator, rounds, `${row.side} rounds`)} on ${pretty(row.map)}${early !== null ? `; ${early}% of ${totalTiming} Operator kills land in the first 40s (timing sample: ${totalTiming} kills, ${timingConfidence} confidence)` : ''}${positions ? `; spatial sample: ${positions} recorded positions, ${spatialConfidence} confidence` : '; no recorded Operator positions, spatial pattern unknown'}.`,
  };
}

export function antiStrat(insight) {
  if (insight.predictability === null || insight.predictability === undefined)
    return 'Spatial pattern unknown on current evidence: no recorded positions to read; gather position data before building a counter around this.';
  if (insight.confidence === 'Very low' || insight.confidence === 'Low')
    return 'Not strongly patterned on current evidence: sample too small to act on; do not over-commit, gather more rounds before building a counter around this.';
  if (insight.predictability >= 45)
    return 'Highly readable: pre-aim / utility-clear the hottest zone early, or bait the setup and punish the repeat.';
  if (insight.predictability >= 25)
    return 'Moderately readable: default-clear the hottest zone when info is quiet; vary timing to deny the repeat.';
  return 'Not strongly patterned on current evidence: do not over-commit; gather more rounds before building a counter around this.';
}
