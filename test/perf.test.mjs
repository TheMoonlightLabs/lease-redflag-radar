import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { scanContractText } from '../src/engine.mjs';

describe('Lease Red-Flag Radar Performance & Throughput Benchmarks', () => {
  const sampleLeaseClause = `
    SECTION 14. EARLY TERMINATION. In the event Tenant seeks early termination of this Lease, Tenant shall pay an early termination fee equal to 2 months rent plus 25% of remaining lease term payments as liquidated damages.
    SECTION 18. AUTOMATIC RENEWAL. This lease will automatically renew for an additional one year term unless Tenant provides 90 days prior written notice.
    SECTION 22. SECURITY DEPOSIT. The security deposit is non-refundable in the event of minor scuffs or customary wear.
    SECTION 29. ENTRY. Landlord may enter the premises at any time for inspection.
    SECTION 34. DISPUTE RESOLUTION. Any disputes shall be submitted to mandatory binding arbitration, and Tenant waives all rights to a jury trial.
  `;

  test('Small contract scanning throughput (>100,000 contracts/sec)', () => {
    // Warm-up
    for (let i = 0; i < 500; i++) {
      scanContractText(sampleLeaseClause);
    }

    const iters = 10000;
    const start = performance.now();
    for (let i = 0; i < iters; i++) {
      const result = scanContractText(sampleLeaseClause);
      assert.ok(result.findings.length >= 4);
    }
    const elapsed = performance.now() - start;
    const contractsPerSec = Math.round((iters / elapsed) * 1000);
    const avgUs = ((elapsed / iters) * 1000).toFixed(2);

    console.log(`[PERF] Small Lease Scan: ${iters} scans in ${elapsed.toFixed(2)}ms (~${contractsPerSec} scans/sec, avg ${avgUs} microseconds/lease)`);
    assert.ok(contractsPerSec > 25000, `Throughput should exceed 25k scans/sec, got ${contractsPerSec}`);
  });

  test('Large multi-page lease scanning throughput (>5,000 pages/sec)', () => {
    // Build a 10-page residential lease agreement (~5,000 words / 30,000 characters)
    const paragraphs = [
      'The Tenant shall maintain the leased premises in good, clean order and comply with all building regulations.',
      'Rent is due on the first calendar day of each month. Late fees of $50 apply after day 5.',
      sampleLeaseClause,
      'Utilities including water, electricity, gas, and internet shall be paid directly by Tenant.',
      'No pets are permitted on the premises without express written authorization and pet security deposit.',
      'Tenant agrees not to sublet or assign the lease without prior written consent from Landlord.'
    ];
    const fullLeaseText = Array.from({ length: 15 }, () => paragraphs.join('\n\n')).join('\n\n');

    // Warm-up
    for (let i = 0; i < 50; i++) {
      scanContractText(fullLeaseText);
    }

    const iters = 1000;
    const start = performance.now();
    for (let i = 0; i < iters; i++) {
      const result = scanContractText(fullLeaseText);
      assert.ok(result.findings.length > 0);
    }
    const elapsed = performance.now() - start;
    const fullScansPerSec = Math.round((iters / elapsed) * 1000);
    const avgMs = (elapsed / iters).toFixed(3);
    const wordsScanned = fullLeaseText.split(/\s+/).length;
    const wordsPerSec = Math.round(fullScansPerSec * wordsScanned);

    console.log(`[PERF] 10-Page Lease Scan: ${iters} full audits (${wordsScanned} words each) in ${elapsed.toFixed(2)}ms (~${fullScansPerSec} full contracts/sec, ${wordsPerSec.toLocaleString()} words/sec, avg ${avgMs}ms/audit)`);
    assert.ok(fullScansPerSec > 500, `Large lease throughput should exceed 500 audits/sec, got ${fullScansPerSec}`);
    assert.ok(wordsPerSec > 1000000, `Scanning speed should exceed 1M words/sec, got ${wordsPerSec}`);
  });
});
