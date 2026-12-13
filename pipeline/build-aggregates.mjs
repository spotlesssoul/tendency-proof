// Tendency Proof ETL: streams GRID VALORANT feeds + ability supplements and
// emits AGGREGATES ONLY (counts per map grid cell). Raw GRID data is licensed
// for the hackathon and must never be committed; aggregate results may be.
// Usage: STL_DATA_DIR=/path/to/stl-hackathon-2026-grid-starter node pipeline/build-aggregates.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import readline from 'node:readline';
import path from 'node:path';

const DATA = process.env.STL_DATA_DIR;
if (!DATA) { console.error('Set STL_DATA_DIR to the GRID starter clone'); process.exit(1); }
const GRID = 20; // 20x20 cells per map
const OUT = process.env.OUT ?? new URL('../public/aggregates.json', import.meta.url).pathname;

const cellOf = (pos, bounds) => {
  if (!pos || !bounds) return null;
  const fx = (pos.x - bounds.min.x) / (bounds.max.x - bounds.min.x);
  const fy = (pos.y - bounds.min.y) / (bounds.max.y - bounds.min.y);
  if (fx < -0.05 || fx > 1.05 || fy < -0.05 || fy > 1.05) return null;
  const cx = Math.min(GRID - 1, Math.max(0, Math.floor(fx * GRID)));
  const cy = Math.min(GRID - 1, Math.max(0, Math.floor(fy * GRID)));
  return cy * GRID + cx;
};

async function* lines(file) {
  const rl = readline.createInterface({ input: fs.createReadStream(file).pipe(zlib.createZstdDecompress()) });
  for await (const l of rl) if (l) yield l;
}

const seriesCsv = fs.readFileSync(path.join(DATA, 'val/series.csv'), 'utf8').trim().split('\n').slice(1);
const SHARD=Number(process.env.SHARD??0), SHARDS=Number(process.env.SHARDS??1);
const seriesIds = seriesCsv.map(r => r.split(',')[0]).filter((_,i)=>i%SHARDS===SHARD);

const ability = new Map();   // key -> {casts, cells:{}, rounds:Set}
const operator = new Map();  // key -> {rounds:Set, cells:{}, kills, timing:[4]}
const denominators = new Map(); // team|map|side -> rounds
const maps = {};             // map -> bounds (first seen)
const teamNames = new Map();
let processed = 0, abilityEvents = 0;

for (const sid of seriesIds) {
  const feed = path.join(DATA, 'val', `events_${sid}_grid.jsonl.zst`);
  if (!fs.existsSync(feed)) continue;
  // supplement: grid_event_id -> precise position
  const supp = new Map();
  const suppFile = path.join(DATA, 'val-ability-supplements', `${sid}.jsonl.zst`);
  if (fs.existsSync(suppFile)) {
    for await (const l of lines(suppFile)) {
      const s = JSON.parse(l);
      if (s.grid_event_id && s.interpolated?.position && s.quality === 'ok')
        supp.set(s.grid_event_id, s.interpolated.position);
    }
  }
  const games = new Map(); // gameId -> {map,bounds,agents:Map(player->agent),teams:Map(id->name)}
  let roundKey = null, roundStartMs = null;
  const opSeenThisRound = new Set();

  for await (const l of lines(feed)) {
    const env = JSON.parse(l);
    for (const ev of env.events) {
      const g = ev.seriesState?.games?.at(-1);
      if (g?.map?.name) {
        if (!games.has(g.id)) games.set(g.id, { map: g.map.name, bounds: g.map.bounds, agents: new Map(), teams: new Map() });
        const gi = games.get(g.id);
        if (g.map.bounds) { gi.bounds = g.map.bounds; maps[g.map.name] ??= g.map.bounds; }
        for (const t of g.teams ?? []) {
          if (t.name) { gi.teams.set(t.id, t.name); teamNames.set(t.id, t.name); }
          for (const p of t.players ?? []) if (p.character?.name) gi.agents.set(p.id, p.character.name);
        }
      }
      const gi = g ? games.get(g.id) : null;

      if (ev.type === 'round-ended-freezetime' && gi) {
        roundKey = `${sid}:${g.id}:${g.segments?.length ?? 0}`;
        roundStartMs = Date.parse(env.occurredAt);
        opSeenThisRound.clear();
        for (const t of g.teams ?? []) {
          if (!t.name || !t.side || t.side === 'none') continue;
          const dk = `${t.name}|${gi.map}|${t.side}`;
          denominators.set(dk, (denominators.get(dk) ?? 0) + 1);
          for (const p of t.players ?? []) {
            const hasOp = (p.inventory?.items ?? []).some(i => i.id === 'operator');
            if (!hasOp) continue;
            const ok = `${t.name}|${gi.map}|${t.side}|${p.name}|${gi.agents.get(p.id) ?? 'unknown'}`;
            if (!operator.has(ok)) operator.set(ok, { rounds: new Set(), cells: {}, kills: 0, timing: [0, 0, 0, 0] });
            const o = operator.get(ok);
            o.rounds.add(roundKey); opSeenThisRound.add(p.id);
            const c = cellOf(p.position, gi.bounds);
            if (c !== null) o.cells[c] = (o.cells[c] ?? 0) + 1;
          }
        }
      }

      if (ev.type === 'player-used-ability' && gi) {
        const a = ev.actor.state; if (!a?.teamId) continue;
        const team = gi.teams.get(a.teamId) ?? teamNames.get(a.teamId);
        if (!team || !a.side || a.side === 'none') continue;
        const pos = supp.get(ev.id) ?? a.game?.position;
        const c = cellOf(pos, gi.bounds); if (c === null) continue;
        const agent = gi.agents.get(a.id) ?? 'unknown';
        const k = `${team}|${gi.map}|${a.side}|${agent}|${ev.target.id}`;
        if (!ability.has(k)) ability.set(k, { casts: 0, cells: {}, rounds: new Set() });
        const rec = ability.get(k);
        rec.casts++; rec.cells[c] = (rec.cells[c] ?? 0) + 1;
        if (roundKey) rec.rounds.add(roundKey);
        abilityEvents++;
      }

      if (ev.type === 'player-killed-player' && gi && roundStartMs) {
        const a = ev.actor.state;
        const wk = a?.round?.weaponKills ?? {};
        if (!wk.operator) continue;
        const team = gi.teams.get(a.teamId) ?? teamNames.get(a.teamId);
        if (!team) continue;
        const ok = `${team}|${gi.map}|${a.side}|${a.name}|${gi.agents.get(a.id) ?? 'unknown'}`;
        if (!operator.has(ok)) operator.set(ok, { rounds: new Set(), cells: {}, kills: 0, timing: [0, 0, 0, 0] });
        const o = operator.get(ok);
        o.kills++;
        const elapsed = (Date.parse(env.occurredAt) - roundStartMs) / 1000;
        const bucket = elapsed < 20 ? 0 : elapsed < 40 ? 1 : elapsed < 70 ? 2 : 3;
        o.timing[bucket]++;
      }
    }
  }
  processed++;
  if (processed % 100 === 0) console.log(`series ${processed}/${seriesIds.length}, ability events ${abilityEvents}`);
}

const out = {
  generatedAt: new Date().toISOString(),
  grid: GRID,
  seriesProcessed: processed,
  abilityEvents,
  maps,
  denominators: Object.fromEntries(denominators),
  ability: [...ability.entries()].map(([k, v]) => {
    const [team, map, side, agent, ab] = k.split('|');
    return { team, map, side, agent, ability: ab, casts: v.casts, roundsWithCast: v.rounds.size, cells: v.cells };
  }).filter(r => r.casts >= 8),
  operator: [...operator.entries()].map(([k, v]) => {
    const [team, map, side, player, agent] = k.split('|');
    return { team, map, side, player, agent, roundsWithOperator: v.rounds.size, cells: v.cells, kills: v.kills, timing: v.timing };
  }).filter(r => r.roundsWithOperator >= 5 || r.kills >= 5),
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`Wrote ${OUT}: ability rows ${out.ability.length}, operator rows ${out.operator.length}, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
