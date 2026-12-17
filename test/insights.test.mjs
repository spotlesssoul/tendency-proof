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

// Suggested by Junie CLI session on 2026-12-15 (developer laptop).
test('predictability increases with concentration', () => {
  assert.equal(predictability({ 1: 8 }, 8, 60), 100);
  assert.equal(predictability({ 1: 4, 2: 4 }, 8, 60), 50);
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

// Regression tests for the five findings from the Junie CLI review
// on 2026-12-15.
test('weak samples cannot trigger strong advice', () => {
  const i = abilityInsight({ team: 'Cloud9', map: 'haven', side: 'defender', agent: 'killjoy', ability: 'alarmbot', casts: 5, roundsWithCast: 5, cells: { 10: 5 } }, 5);
  assert.equal(i.confidence, 'Very low');
  assert.ok(i.predictability <= 24);
  assert.doesNotMatch(antiStrat(i), /Highly readable/);
  assert.match(antiStrat(i), /sample too small/);
});

test('spatial confidence is weighted by observations, not team rounds', () => {
  const i = abilityInsight({ team: 'Cloud9', map: 'haven', side: 'defender', agent: 'killjoy', ability: 'alarmbot', casts: 8, roundsWithCast: 1, cells: { 10: 8 } }, 60);
  assert.equal(i.confidence, 'High');
  assert.equal(i.spatialConfidence, 'Very low');
  assert.ok(i.predictability <= 24);
});

test('missing positions read as unknown, not as no pattern', () => {
  const i = operatorInsight({ team: 'Sentinels', map: 'ascent', side: 'defender', player: 'zekken', agent: 'jett', roundsWithOperator: 30, cells: {}, kills: 5, timing: [2, 1, 1, 1] }, 60);
  assert.equal(i.predictability, null);
  assert.match(i.headline, /spatial pattern unknown/);
  assert.match(antiStrat(i), /Spatial pattern unknown/);
});

test('kill-timing claims carry their own sample size', () => {
  const i = operatorInsight({ team: 'Sentinels', map: 'ascent', side: 'defender', player: 'zekken', agent: 'jett', roundsWithOperator: 30, cells: { 5: 20 }, kills: 1, timing: [1, 0, 0, 0] }, 60);
  assert.equal(i.earlyKillPct, 100);
  assert.equal(i.timingSample, 1);
  assert.equal(i.timingConfidence, 'Very low');
  assert.match(i.headline, /100% of 1 Operator kills/);
});

test('missing denominator renders unavailable, never n/0', () => {
  const i = abilityInsight({ team: 'Cloud9', map: 'haven', side: 'defender', agent: 'killjoy', ability: 'alarmbot', casts: 10, roundsWithCast: 7, cells: { 10: 10 } }, undefined);
  assert.equal(i.pctRounds, null);
  assert.doesNotMatch(i.headline, /\/0/);
  assert.match(i.headline, /denominator unavailable/);
});

// Buy-phase casts can exceed the freezetime denominator (real case:
// Cloud9 Astra stars on Abyss, 22 cast-rounds vs 21 rounds observed).
// The headline must never render an impossible percentage above 100.
test('cast-rounds above denominator render honestly, never over 100%', () => {
  const i = abilityInsight({ team: 'Cloud9', map: 'abyss', side: 'defender', agent: 'astra', ability: 'stars', casts: 75, roundsWithCast: 22, cells: { 10: 16, 11: 9 } }, 21);
  assert.doesNotMatch(i.headline, /105%|22\/21/);
  assert.match(i.headline, /22 recorded rounds \(denominator: 21 rounds observed/);
  assert.equal(i.pctRounds, 100);
});
