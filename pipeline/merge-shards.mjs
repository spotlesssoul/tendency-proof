// Merge shard aggregates produced by build-aggregates.mjs (SHARD/SHARDS env).
import fs from 'node:fs';
const files = process.argv.slice(2);
const shards = files.map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const mergeCells = (a, b) => { for (const [k, v] of Object.entries(b)) a[k] = (a[k] ?? 0) + v; return a; };
const ability = new Map(), operator = new Map(), denominators = {};
let series = 0, events = 0; const maps = {};
for (const s of shards) {
  series += s.seriesProcessed; events += s.abilityEvents; Object.assign(maps, s.maps);
  for (const [k, v] of Object.entries(s.denominators)) denominators[k] = (denominators[k] ?? 0) + v;
  for (const r of s.ability) {
    const k = [r.team, r.map, r.side, r.agent, r.ability].join('|');
    if (!ability.has(k)) ability.set(k, { ...r, cells: { ...r.cells } });
    else { const m = ability.get(k); m.casts += r.casts; m.roundsWithCast += r.roundsWithCast; mergeCells(m.cells, r.cells); }
  }
  for (const r of s.operator) {
    const k = [r.team, r.map, r.side, r.player, r.agent].join('|');
    if (!operator.has(k)) operator.set(k, { ...r, cells: { ...r.cells }, timing: [...r.timing] });
    else { const m = operator.get(k); m.roundsWithOperator += r.roundsWithOperator; m.kills += r.kills; mergeCells(m.cells, r.cells); r.timing.forEach((v, i) => m.timing[i] += v); }
  }
}
const out = { generatedAt: new Date().toISOString(), grid: shards[0].grid, seriesProcessed: series, abilityEvents: events, maps, denominators, ability: [...ability.values()], operator: [...operator.values()] };
fs.writeFileSync(new URL('../public/aggregates.json', import.meta.url), JSON.stringify(out));
console.log(`merged ${series} series, ${events} casts, ability ${out.ability.length}, operator ${out.operator.length}`);
