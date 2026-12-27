/**
 * lease-redflag-radar: 100% Client-Side Predatory Lease & Contract Scanner
 * Zero dependencies, pure deterministic AST/regex rule matching.
 */

export const RULES = [
  {
    id: 'PRED_TERM_001',
    severity: 'HIGH',
    name: 'Predatory Early Termination Penalty',
    category: 'Termination',
    regex: /(?:early\s+termination(?:\s+fee)?|terminate\s+early)[^.]{0,100}?(?:\d+\s+months?|\d+%\s+of\s+remaining|entire\s+remaining\s+rent|all\s+future\s+rent)/i,
    description: 'Requires payment of remaining lease balance or excessive penalty beyond statutory limits.',
    remedy: 'Request standard 1-2 months liquidated damages or re-letting fee cap.'
  },
  {
    id: 'AUTO_RENEW_002',
    severity: 'HIGH',
    name: 'Automatic Multi-Month Renewal Trap',
    category: 'Renewal',
    regex: /automatically\s+renew(?:s)?\s+for\s+(?:an\s+additional\s+)?(?:\d+\s+months?|one\s+year|equal\s+term)/i,
    description: 'Binds tenant to full-year or multi-month renewal unless 60-90+ day written notice is given.',
    remedy: 'Require conversion to month-to-month tenancy upon lease expiration with 30-day notice.'
  },
  {
    id: 'UNILAT_FEE_003',
    severity: 'MEDIUM',
    name: 'Unilateral Fee Escalation',
    category: 'Fees',
    regex: /(?:landlord|lessor)\s+reserves\s+the\s+right\s+to\s+(?:modify|increase|adjust)\s+(?:rent|fees|charges)\s+(?:at\s+any\s+time|upon\s+\d+\s+days\s+notice)/i,
    description: 'Permits landlord to alter rent or mandatory utility/amenity fees mid-lease term.',
    remedy: 'Strike clause or specify fees remain fixed for the duration of the executed lease term.'
  },
  {
    id: 'NON_REF_DEP_004',
    severity: 'HIGH',
    name: 'Non-Refundable Deposit / Forfeiture',
    category: 'Deposits',
    regex: /(?:security\s+deposit|holding\s+fee)\s+(?:is|shall\s+be)\s+non-refundable/i,
    description: 'Designates security deposits as non-refundable in violation of tenant protection statutes.',
    remedy: 'Designate clearly as refundable security deposit subject to statutory itemized deductions.'
  },
  {
    id: 'FORCE_ARB_005',
    severity: 'MEDIUM',
    name: 'Forced Mandatory Arbitration / Class Waiver',
    category: 'Legal Rights',
    regex: /(?:mandatory\s+binding\s+arbitration|waives?\s+(?:all\s+rights?\s+to\s+a\s+)?jury\s+trial|class\s+action\s+waiver)/i,
    description: 'Forces binding commercial arbitration and waives tenant rights to jury trial or class actions.',
    remedy: 'Preserve small-claims court access and strike mandatory binding arbitration provisions.'
  },
  {
    id: 'UNANNOUNCED_ENTRY_006',
    severity: 'HIGH',
    name: 'Unrestricted / Immediate Landlord Entry',
    category: 'Privacy',
    regex: /(?:enter\s+the\s+premises\s+at\s+any\s+time|without\s+(?:prior\s+)?notice\s+for\s+inspection)/i,
    description: 'Allows landlord inspection or access without statutory 24-48 hour advance written notice.',
    remedy: 'Require 24 hours advance written notice for all non-emergency entries.'
  }
];

export function scanContractText(text) {
  if (typeof text !== 'string') {
    throw new TypeError('Input text must be a string');
  }

  const findings = [];
  const lines = text.split(/\r?\n/);

  for (const rule of RULES) {
    let match;
    const globalRegex = new RegExp(rule.regex.source, 'gi');
    while ((match = globalRegex.exec(text)) !== null) {
      // Find line number
      const charIndex = match.index;
      const sub = text.slice(0, charIndex);
      const lineNumber = sub.split(/\r?\n/).length;

      findings.push({
        rule_id: rule.id,
        name: rule.name,
        severity: rule.severity,
        category: rule.category,
        line: lineNumber,
        snippet: match[0],
        description: rule.description,
        remedy: rule.remedy
      });
    }
  }

  const score = calculateRiskScore(findings);

  return {
    risk_score: score.risk_score,
    risk_level: score.risk_level,
    findings_count: findings.length,
    high_severity_count: findings.filter(f => f.severity === 'HIGH').length,
    medium_severity_count: findings.filter(f => f.severity === 'MEDIUM').length,
    findings
  };
}

export function calculateRiskScore(findings) {
  let rawScore = 0;
  for (const f of findings) {
    if (f.severity === 'HIGH') rawScore += 25;
    else if (f.severity === 'MEDIUM') rawScore += 10;
    else rawScore += 5;
  }
  const risk_score = Math.min(100, rawScore);
  let risk_level = 'LOW';
  if (risk_score >= 60) risk_level = 'CRITICAL';
  else if (risk_score >= 35) risk_level = 'ELEVATED';
  else if (risk_score > 0) risk_level = 'MODERATE';

  return { risk_score, risk_level };
}
