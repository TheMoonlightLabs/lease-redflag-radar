import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, scanContractText, calculateRiskScore } from '../src/engine.mjs';

test('RULES definition integrity', () => {
  assert.ok(RULES.length >= 6, 'Must define at least 6 core predatory rules');
  for (const r of RULES) {
    assert.ok(r.id, 'Rule must have ID');
    assert.ok(r.name, 'Rule must have Name');
    assert.ok(r.severity, 'Rule must have Severity');
    assert.ok(r.category, 'Rule must have Category');
    assert.ok(r.regex instanceof RegExp, 'Rule regex must be RegExp');
    assert.ok(r.remedy, 'Rule must provide plain-English remedy');
  }
});

test('PRED_TERM_001: catches predatory early termination penalties', () => {
  const sample = "Tenant agrees that early termination fee shall require payment of 1 month rent + 25% of remaining lease balance.";
  const result = scanContractText(sample);
  assert.equal(result.findings_count, 1);
  assert.equal(result.findings[0].rule_id, 'PRED_TERM_001');
  assert.equal(result.findings[0].severity, 'HIGH');
  assert.ok(result.findings[0].remedy.includes('liquidated damages'));
});

test('AUTO_RENEW_002: catches automatic multi-month renewal trap', () => {
  const sample = "Unless tenant provides 90 days notice, this lease shall automatically renew for an additional one year term.";
  const result = scanContractText(sample);
  assert.equal(result.findings_count, 1);
  assert.equal(result.findings[0].rule_id, 'AUTO_RENEW_002');
  assert.equal(result.findings[0].severity, 'HIGH');
});

test('UNILAT_FEE_003: catches unilateral fee adjustments', () => {
  const sample = "Landlord reserves the right to increase fees at any time during tenancy.";
  const result = scanContractText(sample);
  assert.equal(result.findings_count, 1);
  assert.equal(result.findings[0].rule_id, 'UNILAT_FEE_003');
  assert.equal(result.findings[0].severity, 'MEDIUM');
});

test('NON_REF_DEP_004: catches non-refundable security deposit forfeiture', () => {
  const sample = "Tenant acknowledges that the security deposit is non-refundable upon vacancy.";
  const result = scanContractText(sample);
  assert.equal(result.findings_count, 1);
  assert.equal(result.findings[0].rule_id, 'NON_REF_DEP_004');
  assert.equal(result.findings[0].severity, 'HIGH');
});

test('FORCE_ARB_005: catches forced arbitration & class action waiver', () => {
  const sample = "All disputes arising hereunder shall submit to mandatory binding arbitration, and tenant waives all rights to a jury trial.";
  const result = scanContractText(sample);
  assert.ok(result.findings_count >= 1);
  assert.ok(result.findings.some(f => f.rule_id === 'FORCE_ARB_005'));
});

test('UNANNOUNCED_ENTRY_006: catches unannounced landlord inspection', () => {
  const sample = "Landlord and staff may enter the premises at any time for routine inspection without prior notice.";
  const result = scanContractText(sample);
  assert.ok(result.findings_count >= 1);
  assert.ok(result.findings.some(f => f.rule_id === 'UNANNOUNCED_ENTRY_006'));
});

test('Multi-clause predatory lease analysis & score aggregation', () => {
  const fullLease = `
RESIDENTIAL LEASE AGREEMENT
1. TERM: The lease begins on Oct 1. Unless tenant provides 90 days notice, this lease shall automatically renew for one year.
2. FEES: Landlord reserves the right to modify fees at any time.
3. TERMINATION: Any early termination shall require 2 months rent + 25% of remaining term rent.
4. DEPOSITS: Security deposit is non-refundable.
5. ACCESS: Landlord may enter the premises at any time without notice for inspection.
6. DISPUTES: Tenant waives jury trial and agrees to mandatory binding arbitration.
`;
  const result = scanContractText(fullLease);
  assert.ok(result.findings_count >= 5);
  assert.equal(result.risk_level, 'CRITICAL');
  assert.ok(result.risk_score >= 80);
});

test('Clean tenant-friendly contract yields zero findings', () => {
  const cleanLease = `
RESIDENTIAL LEASE AGREEMENT
1. TERM: 12 months. Upon expiration, lease converts to month-to-month with 30 days notice.
2. FEES: Rent and fees are fixed for the entire duration of the term.
3. ACCESS: Landlord agrees to provide 24 hours advance written notice before any inspection.
4. DEPOSIT: Deposit is fully refundable within 21 days of vacating with an itemized statement.
`;
  const result = scanContractText(cleanLease);
  assert.equal(result.findings_count, 0);
  assert.equal(result.risk_score, 0);
  assert.equal(result.risk_level, 'LOW');
});
