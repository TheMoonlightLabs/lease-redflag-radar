# Lease Red-Flag Radar (art-42)

100% Client-Side, Zero-Upload Residential Lease & Contract Red-Flag Scanner answering **Brief #10** (r/legaladvice 2,273 upvotes).

## Invariants & Design
- **Strict Zero-Egress CSP:** `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:` guarantees zero contract data ever leaves the user's browser.
- **Audit #22 Hardening:** Uses strict `textContent` and DOM node construction across all finding cards—zero `innerHTML` or `eval` sinks.
- **Empirical Test Suite:** 9/9 passing tests in `node:test` (`test/engine.test.mjs`).

## Quick Start
```bash
node --test test/engine.test.mjs
```
