import test from 'node:test';
import assert from 'node:assert/strict';
import { scanContractText, calculateRiskScore } from '../src/engine.mjs';

test('scanContractText: input type validation and empty string handling', () => {
  assert.throws(() => scanContractText(null), TypeError);
  assert.throws(() => scanContractText(12345), TypeError);

  const empty = scanContractText('');
  assert.equal(empty.findings_count, 0);
  assert.equal(empty.risk_score, 0);
  assert.equal(empty.risk_level, 'LOW');
});

test('calculateRiskScore: score capping at 100 and risk tier mappings', () => {
  // Empty
  assert.deepEqual(calculateRiskScore([]), { risk_score: 0, risk_level: 'LOW' });

  // Moderate (1 medium = 10)
  assert.deepEqual(calculateRiskScore([{ severity: 'MEDIUM' }]), { risk_score: 10, risk_level: 'MODERATE' });

  // Elevated (1 high + 1 medium = 35)
  assert.deepEqual(calculateRiskScore([{ severity: 'HIGH' }, { severity: 'MEDIUM' }]), { risk_score: 35, risk_level: 'ELEVATED' });

  // Critical (> 60)
  assert.deepEqual(calculateRiskScore([{ severity: 'HIGH' }, { severity: 'HIGH' }, { severity: 'HIGH' }]), { risk_score: 75, risk_level: 'CRITICAL' });

  // Capped at 100
  const manyHigh = Array.from({ length: 10 }, () => ({ severity: 'HIGH' }));
  const capped = calculateRiskScore(manyHigh);
  assert.equal(capped.risk_score, 100);
  assert.equal(capped.risk_level, 'CRITICAL');
});

test('scanContractText: multiline snippet line tracking', () => {
  const lease = `First line is safe.\nSecond line is also benign.\nTenant waives all rights to a jury trial in any dispute.\nFourth line is safe.`;
  const result = scanContractText(lease);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].rule_id, 'FORCE_ARB_005');
  assert.equal(result.findings[0].line, 3);
});
