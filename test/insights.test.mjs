import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confidence, concentration, predictability, abilityInsight, operatorInsight, antiStrat } from '../lib/insights.mjs';

test('confidence scales with rounds', () => {
  assert.equal(confidence(80), 'High');
  assert.equal(confidence(40), 'Medium');
  assert.equal(confidence(15), 'Low');
  assert.equal(confidence(3), 'Very low');
});

test('concentration is hottest-cell share', () => {
  assert.equal(concentration({ 1: 30, 2: 10 }, 40), 0.75);
  assert.equal(concentration({}, 0), 0);
});

test('predictability needs both pattern and evidence', () => {
  const strong = predictability({ 1: 90, 2: 10 }, 100, 80);
  const weakEvidence = predictability({ 1: 9, 2: 1 }, 10, 8);
  assert.ok(strong > weakEvidence);
  assert.ok(strong <= 100 && weakEvidence >= 0);
});

test('ability insight headline carries evidence', () => {
  const i = abilityInsight({ team: 'Cloud9', map: 'haven', side: 'defender', agent: 'killjoy', ability: 'alarmbot', casts: 50, roundsWithCast: 42, cells: { 10: 30, 11: 20 } }, 70);
  assert.match(i.headline, /42\/70 rounds \(60%\)/);
  assert.equal(i.confidence, 'High');
});

test('operator insight reports early kill share', () => {
  const i = operatorInsight({ team: 'Sentinels', map: 'ascent', side: 'defender', player: 'zekken', agent: 'jett', roundsWithOperator: 30, cells: { 5: 20, 6: 10 }, kills: 20, timing: [8, 6, 4, 2] }, 60);
  assert.equal(i.earlyKillPct, 70);
  assert.match(i.headline, /30\/60/);
});

test('anti-strat refuses to over-commit on weak pattern', () => {
  assert.match(antiStrat({ predictability: 10 }), /do not over-commit/);
  assert.match(antiStrat({ predictability: 60 }), /Highly readable/);
});
