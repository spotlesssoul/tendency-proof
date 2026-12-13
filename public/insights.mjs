// Pure insight engine: turns aggregate counts into evidence-backed tendency
// cards. Every claim carries sample size and a confidence label; weak
// samples are labelled weak instead of being dressed up as facts.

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
// Combines concentration with evidence strength (rounds observed).
export function predictability(cells, casts, rounds) {
  const conc = concentration(cells, casts);
  const evidence = Math.min(1, rounds / 60);
  return Math.round(100 * conc * (0.4 + 0.6 * evidence));
}

export function topCells(cells, n = 3) {
  return Object.entries(cells)
    .map(([cell, count]) => ({ cell: Number(cell), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

export function abilityInsight(row, denominatorRounds) {
  const rounds = denominatorRounds ?? 0;
  const pctRounds = rounds ? Math.round(100 * row.roundsWithCast / rounds) : null;
  const conc = concentration(row.cells, row.casts);
  return {
    ...row,
    denominatorRounds: rounds,
    pctRounds,
    concentration: conc,
    confidence: confidence(rounds),
    predictability: predictability(row.cells, row.casts, rounds),
    headline: `${row.team} ${row.agent} casts ${row.ability} on ${row.map} (${row.side}) in ${row.roundsWithCast}/${rounds} rounds${pctRounds !== null ? ` (${pctRounds}%)` : ''}; hottest zone holds ${Math.round(conc * 100)}% of ${row.casts} casts.`,
  };
}

export function operatorInsight(row, denominatorRounds) {
  const rounds = denominatorRounds ?? 0;
  const pct = rounds ? Math.round(100 * row.roundsWithOperator / rounds) : null;
  const totalTiming = row.timing.reduce((a, b) => a + b, 0);
  const early = totalTiming ? Math.round(100 * (row.timing[0] + row.timing[1]) / totalTiming) : null;
  return {
    ...row,
    denominatorRounds: rounds,
    pctRoundsWithOperator: pct,
    earlyKillPct: early,
    confidence: confidence(rounds),
    predictability: predictability(row.cells, Math.max(1, Object.values(row.cells).reduce((a, b) => a + b, 0)), rounds),
    headline: `${row.player} (${row.team}, ${row.agent}) holds an Operator in ${row.roundsWithOperator}/${rounds} ${row.side} rounds on ${row.map}${pct !== null ? ` (${pct}%)` : ''}${early !== null ? `; ${early}% of Operator kills land in the first 40s` : ''}.`,
  };
}

export function antiStrat(insight) {
  if (insight.predictability >= 45)
    return 'Highly readable: pre-aim / utility-clear the hottest zone early, or bait the setup and punish the repeat.';
  if (insight.predictability >= 25)
    return 'Moderately readable: default-clear the hottest zone when info is quiet; vary timing to deny the repeat.';
  return 'Not strongly patterned on current evidence: do not over-commit; gather more rounds before building a counter around this.';
}
